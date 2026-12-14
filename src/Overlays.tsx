import type { Point } from './types'

const MENU_WIDTH = 230
const MENU_ROW = 40

export type MenuEntry = { label: string; hint?: string; run: () => void }

type MenuProps = { at: Point; entries: MenuEntry[]; onClose: () => void }

export function ContextMenu({ at, entries, onClose }: MenuProps) {
  const left = Math.min(at.x, window.innerWidth - MENU_WIDTH - 8)
  const top = Math.min(at.y, window.innerHeight - entries.length * MENU_ROW - 20)
  return (
    <div
      className="backdrop"
      onPointerDown={onClose}
      onContextMenu={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <ul
        className="menu"
        role="menu"
        style={{ left, top, width: MENU_WIDTH }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {entries.map((entry) => (
          <li key={entry.label} role="none">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose()
                entry.run()
              }}
            >
              <span>{entry.label}</span>
              {entry.hint && <kbd>{entry.hint}</kbd>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

type HintProps = { onCopyAll: () => void; onCancel: () => void }

export function SelectHint({ onCopyAll, onCancel }: HintProps) {
  return (
    <div className="select-hint panel" role="status">
      <span>Bereich aufziehen</span>
      <button type="button" onClick={onCopyAll}>
        Alles kopieren
      </button>
      <button type="button" onClick={onCancel}>
        Abbrechen
      </button>
    </div>
  )
}

type PreviewProps = {
  image: HTMLCanvasElement
  onCopy: () => void
  onSave: () => void
  onClose: () => void
}

export function CopyPreview({ image, onCopy, onSave, onClose }: PreviewProps) {
  return (
    <div className="backdrop dim" onPointerDown={onClose}>
      <div
        className="preview panel"
        role="dialog"
        aria-label="Bild kopieren"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <img src={image.toDataURL('image/png')} alt="Ausgewählter Bereich" />
        <p>Der Browser braucht noch einen Klick zum Kopieren.</p>
        <div className="preview-actions">
          <button type="button" className="primary" onClick={onCopy}>
            Kopieren
          </button>
          <button type="button" onClick={onSave}>
            Als PNG speichern
          </button>
          <button type="button" onClick={onClose}>
            Schließen
          </button>
        </div>
      </div>
    </div>
  )
}

function isApplePlatform(): boolean {
  return /Mac|iPhone|iPad/.test(navigator.platform)
}

const MOD_KEY = isApplePlatform() ? '⌘' : 'Strg'

const LEGEND = [
  { keys: [MOD_KEY, 'S'], label: 'Bereich kopieren' },
  { keys: [MOD_KEY, 'C'], label: 'Alles kopieren' },
  { keys: [MOD_KEY, 'Z'], label: 'Rückgängig' },
  { keys: ['⇧', MOD_KEY, 'Z'], label: 'Wiederholen' },
  { keys: ['Doppelklick'], label: 'Text' },
  { keys: ['Esc'], label: 'Abbrechen' },
]

export function Legend() {
  return (
    <dl className="legend" aria-label="Tastenkürzel">
      {LEGEND.map((row) => (
        <div key={row.label} className="legend-row">
          <dt>
            {row.keys.map((key) => (
              <kbd key={key}>{key}</kbd>
            ))}
          </dt>
          <dd>{row.label}</dd>
        </div>
      ))}
    </dl>
  )
}
