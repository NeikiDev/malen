import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, Dispatch, PointerEvent as ReactPointerEvent } from 'react'
import { distance, panBy, toScreen, toWorld, toWorldRect, zoomAt } from './camera'
import { extendDraftItem, newDraft } from './drafts'
import type { Draft, EraserDraft } from './drafts'
import { erasesAny, moveItemTo } from './erasers'
import { useWindowEvent } from './events'
import type { HistoryAction } from './history'
import { createLayer, paintBoard } from './layers'
import { useLongPress } from './longPress'
import type { Overlay } from './layers'
import { LINE_HEIGHT, contains, itemBounds, textBounds } from './render'
import { PALETTE, TEXT_SIZES } from './theme'
import type { Camera, ColorId, EraserMode, ImageItem, Item, Point, Rect, TextItem, Theme, Tool } from './types'

const TAP_SLOP = 6
const DOUBLE_TAP_MS = 380
const DOUBLE_TAP_DISTANCE = 28
const MIN_SELECTION = 8
const GRID = 24
const MAX_PIXEL_RATIO = 2
const MIN_SAMPLE_GAP = 0.75

type Editor = {
  x: number
  y: number
  text: string
  color: ColorId
  size: number
  original: TextItem | null
}

type Press = { start: Point; moved: boolean; closedEditor: boolean; area: boolean }
type Tap = { time: number; at: Point; addedDot: boolean }
type Pinch = { distance: number; center: Point }
type Span = { from: Point; to: Point }
type Selection = Span & { erase: boolean }
type Movable = TextItem | ImageItem
type Moving = { original: Movable; grab: Point; moved: Movable }
type SafariGestureEvent = Event & { scale: number; clientX: number; clientY: number }

type Props = {
  items: Item[]
  theme: Theme
  tool: Tool
  color: ColorId
  sizeIndex: number
  eraserMode: EraserMode
  camera: Camera
  onCamera: (camera: Camera) => void
  dispatch: Dispatch<HistoryAction>
  onCopyRegion: (region: Rect) => void
  onMenu: (at: Point, item: Item | null) => void
}

function screenPoint(event: { clientX: number; clientY: number }): Point {
  return { x: event.clientX, y: event.clientY }
}

function pinchState(pointers: Map<number, Point>): Pinch {
  const [a, b] = [...pointers.values()]
  return {
    distance: Math.max(1, distance(a, b)),
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  }
}

function isDoubleTap(previous: Tap, at: Point): boolean {
  const recent = performance.now() - previous.time < DOUBLE_TAP_MS
  return recent && distance(previous.at, at) < DOUBLE_TAP_DISTANCE
}

function selectionRect(span: Span): Rect {
  return {
    x: Math.min(span.from.x, span.to.x),
    y: Math.min(span.from.y, span.to.y),
    w: Math.abs(span.to.x - span.from.x),
    h: Math.abs(span.to.y - span.from.y),
  }
}

function isAreaErase(tool: Tool, mode: EraserMode, event: ReactPointerEvent): boolean {
  if (tool !== 'eraser') return false
  return mode === 'area' || (event.shiftKey && event.pointerType === 'mouse')
}

function isText(item: Item): item is TextItem {
  return item.kind === 'text'
}

function isImage(item: Item): item is ImageItem {
  return item.kind === 'image'
}

function findLastAt<T extends Movable>(items: Item[], at: Point, match: (item: Item) => item is T): T | null {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i]
    if (match(item) && contains(itemBounds(item), at.x, at.y)) return item
  }
  return null
}

function findTextAt(items: Item[], at: Point): TextItem | null {
  return findLastAt(items, at, isText)
}

function findMovableAt(items: Item[], at: Point): Movable | null {
  return findTextAt(items, at) ?? findLastAt(items, at, isImage)
}

function overlayOf(active: Moving | null, item: Draft | null): Overlay {
  const items: Item[] = []
  if (active) items.push(active.moved)
  if (item?.kind === 'eraser') return { items, eraser: { kind: 'path', points: item.points, width: item.width } }
  if (item) items.push(item)
  return { items, eraser: null }
}

function gridStyle(camera: Camera): CSSProperties {
  let step = GRID * camera.zoom
  while (step < 16) step *= 2
  return {
    backgroundSize: `${step}px ${step}px`,
    backgroundPosition: `${-camera.x * camera.zoom}px ${-camera.y * camera.zoom}px`,
  }
}

function editorStyle(editor: Editor, camera: Camera, theme: Theme): CSSProperties {
  const position = toScreen(camera, editor)
  const box = textBounds(editor)
  return {
    left: position.x,
    top: position.y,
    width: (box.w + editor.size) * camera.zoom,
    height: box.h * camera.zoom,
    fontSize: editor.size * camera.zoom,
    lineHeight: LINE_HEIGHT,
    color: PALETTE[theme][editor.color],
  }
}

export function Board(props: Props) {
  const { items, theme, tool, color, sizeIndex, eraserMode, camera, onCamera, dispatch, onCopyRegion, onMenu } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight })
  const [editor, setEditor] = useState<Editor | null>(null)
  const [selection, setSelection] = useState<Selection | null>(null)
  const pointers = useRef(new Map<number, Point>())
  const draft = useRef<Draft | null>(null)
  const moving = useRef<Moving | null>(null)
  const press = useRef<Press | null>(null)
  const lastTap = useRef<Tap | null>(null)
  const pinch = useRef<Pinch | null>(null)
  const panFrom = useRef<Point | null>(null)
  const frame = useRef(0)
  const cameraRef = useRef(camera)
  const [layer] = useState(createLayer)
  const pixelRatio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1)
  const isEditing = editor !== null

  cameraRef.current = camera

  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const scene = {
      items,
      theme,
      camera,
      pixelRatio,
      hiddenText: editor?.original ?? null,
      hiddenMove: moving.current?.original ?? null,
    }
    paintBoard(canvas, layer, scene, overlayOf(moving.current, draft.current))
  }
  const drawRef = useRef(draw)
  drawRef.current = draw

  const scheduleDraw = () => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => drawRef.current())
  }

  const moveCamera = (next: Camera) => {
    cameraRef.current = next
    onCamera(next)
  }
  const moveCameraRef = useRef(moveCamera)
  moveCameraRef.current = moveCamera

  useLayoutEffect(() => {
    drawRef.current()
  })

  useLayoutEffect(() => {
    const field = editorRef.current
    if (!isEditing || !field) return
    field.focus()
    field.setSelectionRange(field.value.length, field.value.length)
  }, [isEditing])

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let lastScale = 1
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const current = cameraRef.current
      const zooming = event.ctrlKey || event.metaKey
      const next = zooming
        ? zoomAt(current, screenPoint(event), Math.exp(-event.deltaY * 0.01))
        : panBy(current, event.deltaX, event.deltaY)
      moveCameraRef.current(next)
    }
    const onGestureStart = (event: Event) => {
      event.preventDefault()
      lastScale = 1
    }
    const onGestureChange = (event: Event) => {
      event.preventDefault()
      if (pointers.current.size) return
      const gesture = event as SafariGestureEvent
      moveCameraRef.current(zoomAt(cameraRef.current, screenPoint(gesture), gesture.scale / lastScale))
      lastScale = gesture.scale
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('gesturestart', onGestureStart)
    canvas.addEventListener('gesturechange', onGestureChange)
    return () => {
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('gesturestart', onGestureStart)
      canvas.removeEventListener('gesturechange', onGestureChange)
    }
  }, [])

  const cancelPress = () => {
    draft.current = null
    moving.current = null
    press.current = null
    setSelection(null)
    scheduleDraw()
  }

  useWindowEvent('keydown', (event) => {
    if (event.key !== 'Escape' || !press.current) return
    longPress.cancel()
    cancelPress()
  })

  const openMenu = (at: Point) => {
    longPress.cancel()
    pointers.current.clear()
    lastTap.current = null
    cancelPress()
    onMenu(at, findMovableAt(items, toWorld(cameraRef.current, at)))
  }

  const longPress = useLongPress(TAP_SLOP, openMenu)

  const openEditor = (world: Point) => {
    const hit = findTextAt(items, world)
    if (hit) {
      setEditor({ x: hit.x, y: hit.y, text: hit.text, color: hit.color, size: hit.size, original: hit })
      return
    }
    const size = TEXT_SIZES[sizeIndex]
    setEditor({ x: world.x, y: world.y - (size * LINE_HEIGHT) / 2, text: '', color, size, original: null })
  }

  const commitEditor = () => {
    if (!editor) return
    setEditor(null)
    const text = editor.text.trimEnd()
    const erasers = editor.original?.erasers
    const next: TextItem | null = text.trim()
      ? { kind: 'text', x: editor.x, y: editor.y, text, color: editor.color, size: editor.size, erasers }
      : null
    if (!editor.original) {
      if (next) dispatch({ type: 'add', item: next })
      return
    }
    if (next?.text !== editor.original.text) dispatch({ type: 'replace', old: editor.original, next })
  }

  const startMove = (at: Point) => {
    const world = toWorld(cameraRef.current, at)
    const hit = findMovableAt(items, world)
    if (!hit) return
    moving.current = { original: hit, grab: { x: world.x - hit.x, y: world.y - hit.y }, moved: hit }
  }

  const dragItem = (at: Point) => {
    const active = moving.current
    if (!active) return
    const world = toWorld(cameraRef.current, at)
    active.moved = moveItemTo(active.original, world.x - active.grab.x, world.y - active.grab.y)
    scheduleDraw()
  }

  const hoverCursor = (at: Point): string => {
    if (tool !== 'text') return ''
    return findTextAt(items, toWorld(cameraRef.current, at)) ? 'move' : ''
  }

  const beginTool = (at: Point, area: boolean) => {
    if (area) {
      setSelection({ from: at, to: at, erase: true })
      return
    }
    if (tool === 'text' && !isEditing) startMove(at)
    if (tool === 'select') setSelection({ from: at, to: at, erase: false })
    draft.current = newDraft(tool, toWorld(cameraRef.current, at), color, sizeIndex)
    scheduleDraw()
  }

  const extendDraft = (event: ReactPointerEvent) => {
    const item = draft.current
    if (!item) return
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? []
    const samples = coalesced.length ? coalesced : [event.nativeEvent]
    const view = cameraRef.current
    const points = samples.map((sample) => toWorld(view, screenPoint(sample)))
    extendDraftItem(item, points, event.shiftKey, MIN_SAMPLE_GAP / view.zoom)
    scheduleDraw()
  }

  const updatePinch = () => {
    const previous = pinch.current
    if (!previous || pointers.current.size < 2) return
    const next = pinchState(pointers.current)
    const panned = panBy(
      cameraRef.current,
      previous.center.x - next.center.x,
      previous.center.y - next.center.y,
    )
    moveCamera(zoomAt(panned, next.center, next.distance / previous.distance))
    pinch.current = next
  }

  const finishSelection = (from: Point, to: Point) => {
    setSelection(null)
    const rect = selectionRect({ from, to })
    if (rect.w < MIN_SELECTION || rect.h < MIN_SELECTION) return
    onCopyRegion(toWorldRect(cameraRef.current, rect))
  }

  const finishAreaErase = (from: Point, to: Point, isTap: boolean) => {
    setSelection(null)
    if (isTap) return
    const area = toWorldRect(cameraRef.current, selectionRect({ from, to }))
    dispatch({ type: 'erase', eraser: { kind: 'area', area } })
  }

  const finishEraser = (item: EraserDraft, isTap: boolean): boolean => {
    const eraser = { kind: 'path' as const, points: item.points, width: item.width }
    scheduleDraw()
    dispatch({ type: 'erase', eraser })
    return isTap && erasesAny(items, eraser)
  }

  const finishDraft = (current: Press, isTap: boolean): boolean => {
    const item = draft.current
    draft.current = null
    if (!item) return false
    if (isTap && (current.closedEditor || item.kind === 'shape')) {
      scheduleDraw()
      return false
    }
    if (item.kind === 'eraser') return finishEraser(item, isTap)
    dispatch({ type: 'add', item })
    return isTap
  }

  const finishText = (at: Point, isTap: boolean) => {
    const active = moving.current
    moving.current = null
    if (isTap) {
      openEditor(toWorld(cameraRef.current, at))
      return
    }
    if (active) dispatch({ type: 'replace', old: active.original, next: active.moved })
  }

  const finishTool = (current: Press, at: Point, isTap: boolean): boolean => {
    if (current.area) {
      finishAreaErase(current.start, at, isTap)
      return false
    }
    if (tool === 'text') {
      finishText(at, isTap)
      return false
    }
    if (tool === 'select') {
      finishSelection(current.start, at)
      return false
    }
    return finishDraft(current, isTap)
  }

  const openFromDoubleTap = (previous: Tap, at: Point) => {
    draft.current = null
    moving.current = null
    setSelection(null)
    if (previous.addedDot) dispatch({ type: 'drop' })
    openEditor(toWorld(cameraRef.current, at))
  }

  const finishPress = (current: Press, at: Point) => {
    const isTap = !current.moved
    const previous = lastTap.current
    lastTap.current = null
    if (isTap && previous && isDoubleTap(previous, at)) {
      openFromDoubleTap(previous, at)
      return
    }
    const addedDot = finishTool(current, at, isTap)
    if (isTap) lastTap.current = { time: performance.now(), at, addedDot }
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button === 2) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const at = screenPoint(event)
    if (event.button === 1) {
      panFrom.current = at
      return
    }
    pointers.current.set(event.pointerId, at)
    if (pointers.current.size === 2) {
      longPress.cancel()
      cancelPress()
      pinch.current = pinchState(pointers.current)
      return
    }
    if (pointers.current.size > 2) return
    if (isEditing) editorRef.current?.blur()
    const area = isAreaErase(tool, eraserMode, event)
    press.current = { start: at, moved: false, closedEditor: isEditing, area }
    beginTool(at, area)
    longPress.begin(at, event.pointerType)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const at = screenPoint(event)
    if (panFrom.current) {
      moveCamera(panBy(cameraRef.current, panFrom.current.x - at.x, panFrom.current.y - at.y))
      panFrom.current = at
      return
    }
    if (!pointers.current.has(event.pointerId)) {
      event.currentTarget.style.cursor = hoverCursor(at)
      return
    }
    pointers.current.set(event.pointerId, at)
    longPress.track(at)
    if (pinch.current) {
      updatePinch()
      return
    }
    const current = press.current
    if (!current) return
    if (distance(at, current.start) > TAP_SLOP) current.moved = true
    setSelection((active) => active && { ...active, to: at })
    extendDraft(event)
    dragItem(at)
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button === 1) {
      panFrom.current = null
      return
    }
    longPress.cancel()
    if (!pointers.current.delete(event.pointerId)) return
    if (pinch.current) {
      if (pointers.current.size === 0) pinch.current = null
      return
    }
    const current = press.current
    press.current = null
    if (current) finishPress(current, screenPoint(event))
  }

  const handlePointerCancel = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    longPress.cancel()
    pointers.current.delete(event.pointerId)
    panFrom.current = null
    if (pointers.current.size === 0) pinch.current = null
    cancelPress()
  }

  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault()
    openMenu(screenPoint(event))
  }

  const handleEditorKey = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const done = event.key === 'Escape' || (event.key === 'Enter' && !event.shiftKey)
    if (!done) return
    event.preventDefault()
    event.currentTarget.blur()
  }

  const marquee = selection && selectionRect(selection)

  return (
    <div className="board" data-tool={tool} style={gridStyle(camera)}>
      <canvas
        ref={canvasRef}
        width={Math.round(viewport.w * pixelRatio)}
        height={Math.round(viewport.h * pixelRatio)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={handleContextMenu}
      />
      {marquee && (
        <div
          className={selection?.erase ? 'marquee erase' : 'marquee'}
          style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }}
        />
      )}
      {editor && (
        <textarea
          ref={editorRef}
          className="text-editor"
          style={editorStyle(editor, camera, theme)}
          value={editor.text}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Text"
          onChange={(event) => setEditor({ ...editor, text: event.target.value })}
          onKeyDown={handleEditorKey}
          onBlur={commitEditor}
        />
      )}
    </div>
  )
}
