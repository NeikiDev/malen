import { memo, useMemo } from 'react'
import { useFocusScope } from './focus'
import type { FocusMove } from './focus'
import type { Point } from './types'

const MENU_WIDTH = 230
const MENU_ROW = 40
const MENU_SEPARATOR = 9
const MENU_PADDING = 20
const MENU_MARGIN = 8
const MENU_KEYS: Record<string, FocusMove> = {
  ArrowDown: 'next',
  ArrowUp: 'previous',
  Home: 'first',
  End: 'last',
}
const DIALOG_KEYS: Record<string, FocusMove> = {}

export type MenuEntry = { label: string; hint?: string; disabled?: boolean; run: () => void }

type MenuProps = { at: Point; groups: MenuEntry[][]; onClose: () => void }

type EntryProps = { entry: MenuEntry; onClose: () => void }

type GroupProps = { group: MenuEntry[]; first: boolean; onClose: () => void }

function menuHeight(groups: MenuEntry[][]): number {
  const rows = groups.reduce((count, group) => count + group.length, 0)
  return rows * MENU_ROW + (groups.length - 1) * MENU_SEPARATOR + MENU_PADDING
}

function menuPosition(at: Point, groups: MenuEntry[][]): Point {
  const x = Math.min(at.x, window.innerWidth - MENU_WIDTH - MENU_MARGIN)
  const y = Math.min(at.y, window.innerHeight - menuHeight(groups))
  return { x: Math.max(MENU_MARGIN, x), y: Math.max(MENU_MARGIN, y) }
}

function MenuItem({ entry, onClose }: EntryProps) {
  return (
    <li role="none">
      <button
        type="button"
        role="menuitem"
        disabled={entry.disabled}
        onClick={() => {
          onClose()
          entry.run()
        }}
      >
        <span>{entry.label}</span>
        {entry.hint && <kbd>{entry.hint}</kbd>}
      </button>
    </li>
  )
}

function MenuGroup({ group, first, onClose }: GroupProps) {
  return (
    <>
      {!first && <li role="separator" className="menu-separator" />}
      {group.map((entry) => (
        <MenuItem key={entry.label} entry={entry} onClose={onClose} />
      ))}
    </>
  )
}

export function ContextMenu({ at, groups, onClose }: MenuProps) {
  const position = menuPosition(at, groups)
  const scope = useFocusScope<HTMLUListElement>(MENU_KEYS)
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
        ref={scope.ref}
        className="menu"
        role="menu"
        style={{ left: position.x, top: position.y, width: MENU_WIDTH }}
        onKeyDown={scope.onKeyDown}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {groups.map((group, index) => (
          <MenuGroup key={group[0].label} group={group} first={index === 0} onClose={onClose} />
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
  fallback: boolean
  onCopy: () => void
  onShare?: () => void
  onSave: () => void
  onClose: () => void
}

function previewNote(fallback: boolean): string {
  if (fallback) return 'Der Browser braucht noch einen Klick zum Kopieren.'
  return 'Kopieren oder direkt an eine App senden.'
}

export function CopyPreview({ image, fallback, onCopy, onShare, onSave, onClose }: PreviewProps) {
  const source = useMemo(() => image.toDataURL('image/png'), [image])
  const scope = useFocusScope<HTMLDivElement>(DIALOG_KEYS)
  return (
    <div className="backdrop dim" onPointerDown={onClose}>
      <div
        ref={scope.ref}
        className="preview panel"
        role="dialog"
        aria-modal="true"
        aria-label="Bild kopieren"
        tabIndex={-1}
        onKeyDown={scope.onKeyDown}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <img src={source} alt="Ausgewählter Bereich" />
        <p>{previewNote(fallback)}</p>
        <div className="preview-actions">
          <button type="button" className="primary" onClick={onCopy}>
            Kopieren
          </button>
          {onShare && (
            <button type="button" onClick={onShare}>
              Teilen
            </button>
          )}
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
  { keys: [MOD_KEY, 'V'], label: 'Bild einfügen' },
  { keys: [MOD_KEY, 'Z'], label: 'Rückgängig' },
  { keys: ['⇧', MOD_KEY, 'Z'], label: 'Wiederholen' },
  { keys: ['+', '−', '0'], label: 'Zoom' },
  { keys: [MOD_KEY, 'Scrollen'], label: 'Zoom stufenlos' },
  { keys: ['Doppelklick'], label: 'Text' },
  { keys: ['Rechtsklick'], label: 'Menü' },
  { keys: ['Esc'], label: 'Abbrechen' },
]

export const Legend = memo(function Legend() {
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
})

export const VersionTag = memo(function VersionTag() {
  return <p className="version-tag">Malen {import.meta.env.VITE_APP_VERSION}</p>
})
