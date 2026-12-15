import { memo, useRef } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import {
  AreaIcon,
  ArrowIcon,
  EraserIcon,
  ImageIcon,
  MinusIcon,
  MoonIcon,
  PenIcon,
  PlusIcon,
  RectIcon,
  RedoIcon,
  SunIcon,
  TextIcon,
  TrashIcon,
  UndoIcon,
} from './icons'
import { MAX_ZOOM, MIN_ZOOM } from './camera'
import { COLOR_IDS, COLOR_NAMES, PALETTE, STROKE_WIDTHS } from './theme'
import type { ColorId, EraserMode, Theme, Tool } from './types'

const SIZE_NAMES = ['Dünn', 'Mittel', 'Dick']
const SIZE_DOTS = [6, 10, 16]
const ERASER_MODES: { id: EraserMode; label: string; title: string }[] = [
  { id: 'stroke', label: 'Strich', title: 'Entlang des Strichs radieren' },
  { id: 'area', label: 'Bereich', title: 'Bereich aufziehen und radieren (mit Maus auch ⇧ + Ziehen)' },
]

type ButtonProps = {
  label: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
  shortcut?: string
  children: ReactNode
}

function IconButton({ label, onClick, active, disabled, shortcut, children }: ButtonProps) {
  return (
    <button
      type="button"
      className="icon-button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
      {shortcut && <kbd className="shortcut">{shortcut}</kbd>}
    </button>
  )
}

type TopBarProps = {
  theme: Theme
  selecting: boolean
  canUndo: boolean
  canRedo: boolean
  canClear: boolean
  onUndo: () => void
  onRedo: () => void
  onClear: () => void
  onToggleTheme: () => void
  onToggleSelect: () => void
}

export const TopBar = memo(function TopBar(props: TopBarProps) {
  return (
    <header className="top-bar">
      <div className="panel">
        <IconButton label="Rückgängig (⌘Z)" onClick={props.onUndo} disabled={!props.canUndo}>
          <UndoIcon />
        </IconButton>
        <IconButton label="Wiederholen (⇧⌘Z)" onClick={props.onRedo} disabled={!props.canRedo}>
          <RedoIcon />
        </IconButton>
        <IconButton label="Alles löschen" onClick={props.onClear} disabled={!props.canClear}>
          <TrashIcon />
        </IconButton>
      </div>
      <div className="panel">
        <IconButton
          label={props.theme === 'dark' ? 'Heller Modus' : 'Dunkler Modus'}
          onClick={props.onToggleTheme}
        >
          {props.theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </IconButton>
        <button
          type="button"
          className="copy-button"
          title="Bereich kopieren (⌘S)"
          aria-pressed={props.selecting}
          onClick={props.onToggleSelect}
        >
          <AreaIcon />
          <span>Kopieren</span>
        </button>
      </div>
    </header>
  )
})

type DockProps = {
  theme: Theme
  tool: Tool
  color: ColorId
  sizeIndex: number
  eraserMode: EraserMode
  onTool: (tool: Tool) => void
  onColor: (color: ColorId) => void
  onSize: (index: number) => void
  onEraserMode: (mode: EraserMode) => void
  onImage: (file: File) => void
}

type SwatchProps = { theme: Theme; color: ColorId; onColor: (color: ColorId) => void }

function ColorSwatches({ theme, color, onColor }: SwatchProps) {
  return COLOR_IDS.map((id) => (
    <button
      key={id}
      type="button"
      className="swatch"
      title={COLOR_NAMES[id]}
      aria-label={COLOR_NAMES[id]}
      aria-pressed={color === id}
      style={{ background: PALETTE[theme][id] }}
      onClick={() => onColor(id)}
    />
  ))
}

type ModeProps = { mode: EraserMode; onMode: (mode: EraserMode) => void }

function EraserModeSwitch({ mode, onMode }: ModeProps) {
  return (
    <div className="mode-switch" role="group" aria-label="Radierer-Modus">
      {ERASER_MODES.map((entry) => (
        <button
          key={entry.id}
          type="button"
          className="mode-button"
          title={entry.title}
          aria-pressed={mode === entry.id}
          onClick={() => onMode(entry.id)}
        >
          {entry.label}
        </button>
      ))}
    </div>
  )
}

function ImagePicker({ onImage }: { onImage: (file: File) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onImage(file)
  }
  return (
    <>
      <IconButton label="Bild einfügen" onClick={() => inputRef.current?.click()}>
        <ImageIcon />
      </IconButton>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={handleChange} />
    </>
  )
}

export const Dock = memo(function Dock(props: DockProps) {
  const { theme, tool, color, sizeIndex, eraserMode, onTool, onColor, onSize, onEraserMode, onImage } = props
  return (
    <footer className="dock">
      <div className="panel">
        <IconButton label="Stift (P)" shortcut="P" active={tool === 'pen'} onClick={() => onTool('pen')}>
          <PenIcon />
        </IconButton>
        <IconButton label="Radierer (E)" shortcut="E" active={tool === 'eraser'} onClick={() => onTool('eraser')}>
          <EraserIcon />
        </IconButton>
        <IconButton label="Text (T oder Doppelklick)" shortcut="T" active={tool === 'text'} onClick={() => onTool('text')}>
          <TextIcon />
        </IconButton>
        <IconButton label="Pfeil (A)" shortcut="A" active={tool === 'arrow'} onClick={() => onTool('arrow')}>
          <ArrowIcon />
        </IconButton>
        <IconButton label="Rechteck (R)" shortcut="R" active={tool === 'rect'} onClick={() => onTool('rect')}>
          <RectIcon />
        </IconButton>
        <span className="divider" />
        <ImagePicker onImage={onImage} />
      </div>
      <div className="panel">
        {STROKE_WIDTHS.map((width, index) => (
          <IconButton
            key={width}
            label={SIZE_NAMES[index]}
            active={sizeIndex === index}
            onClick={() => onSize(index)}
          >
            <span className="size-dot" style={{ width: SIZE_DOTS[index], height: SIZE_DOTS[index] }} />
          </IconButton>
        ))}
        <span className="divider" />
        {tool === 'eraser' ? (
          <EraserModeSwitch mode={eraserMode} onMode={onEraserMode} />
        ) : (
          <ColorSwatches theme={theme} color={color} onColor={onColor} />
        )}
      </div>
    </footer>
  )
})

type ZoomProps = { zoom: number; onZoomIn: () => void; onZoomOut: () => void; onReset: () => void }

function zoomLabel(zoom: number): string {
  return `${Math.round(zoom * 100)}\u00a0%`
}

export const ZoomControl = memo(function ZoomControl({ zoom, onZoomIn, onZoomOut, onReset }: ZoomProps) {
  return (
    <div className="zoom-control panel">
      <IconButton label="Vergrößern" onClick={onZoomIn} disabled={zoom >= MAX_ZOOM}>
        <PlusIcon />
      </IconButton>
      <button type="button" className="zoom-level" title="Zoom zurücksetzen" aria-label="Zoom zurücksetzen" onClick={onReset}>
        {zoomLabel(zoom)}
      </button>
      <IconButton label="Verkleinern" onClick={onZoomOut} disabled={zoom <= MIN_ZOOM}>
        <MinusIcon />
      </IconButton>
    </div>
  )
})
