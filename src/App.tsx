import { useEffect, useReducer, useState } from 'react'
import { Board } from './Board'
import { START_CAMERA, viewportCenter, zoomAt, zoomTo } from './camera'
import { canShareFiles, copyCanvas, downloadCanvas, preparePng, shareCanvas } from './clipboard'
import { useStableHandler, useWindowEvent } from './events'
import { EMPTY_HISTORY, canReorder, historyReducer } from './history'
import type { Order } from './history'
import { firstImageFile, loadImage, placeImage } from './images'
import { ContextMenu, CopyPreview, Legend, SelectHint, VersionTag } from './Overlays'
import type { MenuEntry } from './Overlays'
import { contentBounds, renderRegion } from './render'
import { applyTheme, initialTheme } from './theme'
import { Dock, TopBar, ZoomControl } from './Toolbar'
import type { ColorId, EraserMode, Item, Point, Rect, Theme, Tool } from './types'

const TOAST_MS = 2400
const COPIED = 'Kopiert. Jetzt bei Claude einfügen.'
const CAN_SHARE = canShareFiles()
const TOOL_KEYS: Record<string, Tool> = { p: 'pen', b: 'pen', e: 'eraser', t: 'text', a: 'arrow', r: 'rect' }
const ZOOM_STEP = 1.25
const ZOOM_KEYS: Record<string, number> = { '+': ZOOM_STEP, '=': ZOOM_STEP, '-': 1 / ZOOM_STEP }

type Toast = { id: number; text: string }
type Preview = { image: HTMLCanvasElement; fallback: boolean }
type Menu = { at: Point; item: Item | null }

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement
}

function isSaveShortcut(event: KeyboardEvent, key: string): boolean {
  return key === 's' && (event.metaKey || event.ctrlKey)
}

function blurTyping() {
  const active = document.activeElement
  if (isTyping(active)) (active as HTMLElement).blur()
}

function isFileDrag(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes('Files') ?? false
}

function prefersShareSheet(): boolean {
  return CAN_SHARE && window.matchMedia('(pointer: coarse)').matches
}

export function App() {
  const [history, dispatch] = useReducer(historyReducer, EMPTY_HISTORY)
  const [tool, setTool] = useState<Tool>('pen')
  const [drawTool, setDrawTool] = useState<Tool>('pen')
  const [color, setColor] = useState<ColorId>('ink')
  const [sizeIndex, setSizeIndex] = useState(1)
  const [eraserMode, setEraserMode] = useState<EraserMode>('stroke')
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [camera, setCamera] = useState(START_CAMERA)
  const [toast, setToast] = useState<Toast | null>(null)
  const [menu, setMenu] = useState<Menu | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const selecting = tool === 'select'
  const overlayOpen = menu !== null || preview !== null

  useEffect(() => applyTheme(theme), [theme])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = (text: string) => setToast({ id: Date.now(), text })

  const pickTool = useStableHandler((next: Tool) => {
    setTool(next)
    if (next !== 'select') setDrawTool(next)
  })

  const leaveSelect = () => setTool(drawTool)

  const undo = useStableHandler(() => dispatch({ type: 'undo' }))
  const redo = useStableHandler(() => dispatch({ type: 'redo' }))
  const clear = useStableHandler(() => dispatch({ type: 'clear' }))
  const toggleTheme = useStableHandler(() => setTheme(theme === 'dark' ? 'light' : 'dark'))
  const toggleSelect = useStableHandler(() => (selecting ? leaveSelect() : pickTool('select')))
  const zoomBy = useStableHandler((factor: number) => setCamera((current) => zoomAt(current, viewportCenter(), factor)))
  const zoomIn = useStableHandler(() => zoomBy(ZOOM_STEP))
  const zoomOut = useStableHandler(() => zoomBy(1 / ZOOM_STEP))
  const resetZoom = useStableHandler(() => setCamera((current) => zoomTo(current, viewportCenter(), 1)))

  const openPreview = (image: HTMLCanvasElement, fallback: boolean) => {
    if (CAN_SHARE) preparePng(image)
    setPreview({ image, fallback })
  }

  const copy = async (region: Rect | null) => {
    const target = region ?? contentBounds(history.items)
    if (!target) {
      showToast('Noch nichts zum Kopieren da')
      return
    }
    const image = renderRegion(history.items, target, theme)
    if (prefersShareSheet()) {
      openPreview(image, false)
      return
    }
    if (await copyCanvas(image)) showToast(COPIED)
    else openPreview(image, true)
  }

  const copyAll = () => {
    leaveSelect()
    void copy(null)
  }

  const copyRegion = (region: Rect) => {
    leaveSelect()
    void copy(region)
  }

  const saveAll = () => {
    const target = contentBounds(history.items)
    if (!target) {
      showToast('Noch nichts zum Speichern da')
      return
    }
    downloadCanvas(renderRegion(history.items, target, theme))
  }

  const retryCopy = async () => {
    if (!preview) return
    const copied = await copyCanvas(preview.image)
    showToast(copied ? COPIED : 'Kopieren ist hier nicht erlaubt, bitte speichern')
    if (copied) setPreview(null)
  }

  const sharePreview = async () => {
    if (!preview) return
    const result = await shareCanvas(preview.image)
    if (result === 'shared') setPreview(null)
    if (result === 'failed') showToast('Teilen hat nicht geklappt, bitte speichern')
  }

  const closeOverlays = () => {
    setMenu(null)
    setPreview(null)
    if (selecting) leaveSelect()
  }

  const startAreaSelect = () => {
    blurTyping()
    setMenu(null)
    setPreview(null)
    pickTool('select')
  }

  const handleShortcut = (event: KeyboardEvent, key: string) => {
    if (key === 'z') {
      event.preventDefault()
      dispatch({ type: event.shiftKey ? 'redo' : 'undo' })
    }
    if (key === 'c') {
      event.preventDefault()
      void copy(null)
    }
  }

  const insertImage = async (file: File, at?: Point) => {
    const bitmap = await loadImage(file)
    if (!bitmap) return
    dispatch({ type: 'add', item: placeImage(bitmap, camera, at) })
  }

  const pickImage = useStableHandler((file: File) => void insertImage(file))

  useWindowEvent('paste', (event) => {
    const file = firstImageFile(event.clipboardData?.files)
    if (!file) return
    event.preventDefault()
    void insertImage(file)
  })

  useWindowEvent('dragover', (event) => {
    if (isFileDrag(event)) event.preventDefault()
  })

  useWindowEvent('drop', (event) => {
    if (!isFileDrag(event)) return
    event.preventDefault()
    const file = firstImageFile(event.dataTransfer?.files)
    if (file) void insertImage(file, { x: event.clientX, y: event.clientY })
  })

  useWindowEvent('keydown', (event) => {
    const key = event.key.toLowerCase()
    if (isSaveShortcut(event, key)) {
      event.preventDefault()
      startAreaSelect()
      return
    }
    if (isTyping(event.target)) return
    if (key === 'escape') closeOverlays()
    if (overlayOpen) return
    if (event.metaKey || event.ctrlKey) {
      handleShortcut(event, key)
      return
    }
    if (key === 'enter' && selecting) copyAll()
    if (TOOL_KEYS[key]) pickTool(TOOL_KEYS[key])
    if (ZOOM_KEYS[key]) zoomBy(ZOOM_KEYS[key])
    if (key === '0') resetZoom()
  })

  const openMenu = (at: Point, item: Item | null) => setMenu({ at, item })

  const orderEntry = (item: Item, label: string, to: Order): MenuEntry => ({
    label,
    disabled: !canReorder(history.items, item, to),
    run: () => dispatch({ type: 'reorder', item, to }),
  })

  const itemEntries = (item: Item): MenuEntry[] => [
    orderEntry(item, 'In den Vordergrund', 'front'),
    orderEntry(item, 'In den Hintergrund', 'back'),
    { label: 'Löschen', run: () => dispatch({ type: 'replace', old: item, next: null }) },
  ]

  const menuEntries: MenuEntry[] = [
    { label: 'Bereich kopieren', hint: '⌘S', run: () => pickTool('select') },
    { label: 'Alles kopieren', hint: '⌘C', run: copyAll },
    { label: 'Als PNG speichern', run: saveAll },
    { label: 'Rückgängig', hint: '⌘Z', run: undo },
    { label: 'Alles löschen', run: clear },
  ]

  return (
    <>
      <Board
        items={history.items}
        theme={theme}
        tool={tool}
        color={color}
        sizeIndex={sizeIndex}
        eraserMode={eraserMode}
        camera={camera}
        onCamera={setCamera}
        dispatch={dispatch}
        onCopyRegion={copyRegion}
        onMenu={openMenu}
      />
      <TopBar
        theme={theme}
        selecting={selecting}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        canClear={history.items.length > 0}
        onUndo={undo}
        onRedo={redo}
        onClear={clear}
        onToggleTheme={toggleTheme}
        onToggleSelect={toggleSelect}
      />
      <ZoomControl zoom={camera.zoom} onZoomIn={zoomIn} onZoomOut={zoomOut} onReset={resetZoom} />
      <Legend />
      <VersionTag />
      {selecting && <SelectHint onCopyAll={copyAll} onCancel={leaveSelect} />}
      <Dock
        theme={theme}
        tool={tool}
        color={color}
        sizeIndex={sizeIndex}
        eraserMode={eraserMode}
        onTool={pickTool}
        onColor={setColor}
        onSize={setSizeIndex}
        onEraserMode={setEraserMode}
        onImage={pickImage}
      />
      {menu && (
        <ContextMenu
          at={menu.at}
          groups={menu.item ? [itemEntries(menu.item), menuEntries] : [menuEntries]}
          onClose={() => setMenu(null)}
        />
      )}
      {preview && (
        <CopyPreview
          image={preview.image}
          fallback={preview.fallback}
          onCopy={() => void retryCopy()}
          onShare={CAN_SHARE ? () => void sharePreview() : undefined}
          onSave={() => downloadCanvas(preview.image)}
          onClose={() => setPreview(null)}
        />
      )}
      {toast && (
        <div key={toast.id} className="toast" role="status">
          {toast.text}
        </div>
      )}
    </>
  )
}
