import { useEffect, useReducer, useRef, useState } from 'react'
import { Board } from './Board'
import { START_CAMERA } from './camera'
import { copyCanvas, downloadCanvas } from './clipboard'
import { EMPTY_HISTORY, historyReducer } from './history'
import { ContextMenu, CopyPreview, Legend, SelectHint } from './Overlays'
import type { MenuEntry } from './Overlays'
import { contentBounds, renderRegion } from './render'
import { applyTheme, initialTheme } from './theme'
import { Dock, TopBar } from './Toolbar'
import type { ColorId, Point, Rect, Theme, Tool } from './types'

const TOAST_MS = 2400
const TOOL_KEYS: Record<string, Tool> = { p: 'pen', b: 'pen', e: 'eraser', t: 'text' }

type Toast = { id: number; text: string }

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement
}

function useWindowKeydown(handler: (event: KeyboardEvent) => void) {
  const latest = useRef(handler)
  latest.current = handler
  useEffect(() => {
    const listener = (event: KeyboardEvent) => latest.current(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
}

export function App() {
  const [history, dispatch] = useReducer(historyReducer, EMPTY_HISTORY)
  const [tool, setTool] = useState<Tool>('pen')
  const [drawTool, setDrawTool] = useState<Tool>('pen')
  const [color, setColor] = useState<ColorId>('ink')
  const [sizeIndex, setSizeIndex] = useState(1)
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [camera, setCamera] = useState(START_CAMERA)
  const [toast, setToast] = useState<Toast | null>(null)
  const [menu, setMenu] = useState<Point | null>(null)
  const [preview, setPreview] = useState<HTMLCanvasElement | null>(null)
  const selecting = tool === 'select'

  useEffect(() => applyTheme(theme), [theme])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = (text: string) => setToast({ id: Date.now(), text })

  const pickTool = (next: Tool) => {
    setTool(next)
    if (next !== 'select') setDrawTool(next)
  }

  const leaveSelect = () => setTool(drawTool)

  const copy = async (region: Rect | null) => {
    const target = region ?? contentBounds(history.items)
    if (!target) {
      showToast('Noch nichts zum Kopieren da')
      return
    }
    const image = renderRegion(history.items, target, theme)
    if (await copyCanvas(image)) showToast('Kopiert. Jetzt bei Claude einfügen.')
    else setPreview(image)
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
    const copied = await copyCanvas(preview)
    showToast(copied ? 'Kopiert. Jetzt bei Claude einfügen.' : 'Kopieren ist hier nicht erlaubt, bitte speichern')
    if (copied) setPreview(null)
  }

  const closeOverlays = () => {
    setMenu(null)
    setPreview(null)
    if (selecting) leaveSelect()
  }

  const handleShortcut = (event: KeyboardEvent, key: string) => {
    if (key === 's') {
      event.preventDefault()
      pickTool('select')
    }
    if (key === 'z') {
      event.preventDefault()
      dispatch({ type: event.shiftKey ? 'redo' : 'undo' })
    }
    if (key === 'c') {
      event.preventDefault()
      void copy(null)
    }
  }

  useWindowKeydown((event) => {
    if (isTyping(event.target)) return
    const key = event.key.toLowerCase()
    if (event.metaKey || event.ctrlKey) {
      handleShortcut(event, key)
      return
    }
    if (key === 'escape') closeOverlays()
    if (key === 'enter' && selecting) copyAll()
    if (TOOL_KEYS[key]) pickTool(TOOL_KEYS[key])
  })

  const menuEntries: MenuEntry[] = [
    { label: 'Bereich kopieren', hint: '⌘S', run: () => pickTool('select') },
    { label: 'Alles kopieren', hint: '⌘C', run: copyAll },
    { label: 'Als PNG speichern', run: saveAll },
    { label: 'Rückgängig', hint: '⌘Z', run: () => dispatch({ type: 'undo' }) },
    { label: 'Alles löschen', run: () => dispatch({ type: 'clear' }) },
  ]

  return (
    <>
      <Board
        items={history.items}
        theme={theme}
        tool={tool}
        color={color}
        sizeIndex={sizeIndex}
        camera={camera}
        onCamera={setCamera}
        dispatch={dispatch}
        onCopyRegion={copyRegion}
        onMenu={setMenu}
      />
      <TopBar
        theme={theme}
        selecting={selecting}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        canClear={history.items.length > 0}
        onUndo={() => dispatch({ type: 'undo' })}
        onRedo={() => dispatch({ type: 'redo' })}
        onClear={() => dispatch({ type: 'clear' })}
        onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        onToggleSelect={() => (selecting ? leaveSelect() : pickTool('select'))}
      />
      <Legend />
      {selecting && <SelectHint onCopyAll={copyAll} onCancel={leaveSelect} />}
      <Dock
        theme={theme}
        tool={tool}
        color={color}
        sizeIndex={sizeIndex}
        onTool={pickTool}
        onColor={setColor}
        onSize={setSizeIndex}
      />
      {menu && <ContextMenu at={menu} entries={menuEntries} onClose={() => setMenu(null)} />}
      {preview && (
        <CopyPreview
          image={preview}
          onCopy={() => void retryCopy()}
          onSave={() => downloadCanvas(preview)}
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
