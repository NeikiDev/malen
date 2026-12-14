import { eraseItems } from './erasers'
import type { EraserPath, Item } from './types'

export type History = {
  items: Item[]
  past: Item[][]
  future: Item[][]
}

export type Order = 'front' | 'back'

export type HistoryAction =
  | { type: 'add'; item: Item }
  | { type: 'replace'; old: Item; next: Item | null }
  | { type: 'reorder'; item: Item; to: Order }
  | { type: 'erase'; path: EraserPath }
  | { type: 'clear' }
  | { type: 'drop' }
  | { type: 'undo' }
  | { type: 'redo' }

export const EMPTY_HISTORY: History = { items: [], past: [], future: [] }

function commit(state: History, items: Item[]): History {
  return { items, past: [...state.past, state.items], future: [] }
}

function replaceItem(items: Item[], old: Item, next: Item | null): Item[] {
  if (!next) return items.filter((item) => item !== old)
  return items.map((item) => (item === old ? next : item))
}

function replace(state: History, old: Item, next: Item | null): History {
  if (!state.items.includes(old)) return state
  return commit(state, replaceItem(state.items, old, next))
}

export function canReorder(items: Item[], item: Item, to: Order): boolean {
  const index = items.indexOf(item)
  if (index < 0) return false
  const edge = to === 'front' ? items.length - 1 : 0
  return index !== edge
}

function moveToEdge(items: Item[], item: Item, to: Order): Item[] {
  const rest = items.filter((entry) => entry !== item)
  return to === 'front' ? [...rest, item] : [item, ...rest]
}

function reorder(state: History, item: Item, to: Order): History {
  if (!canReorder(state.items, item, to)) return state
  return commit(state, moveToEdge(state.items, item, to))
}

function erase(state: History, path: EraserPath): History {
  const items = eraseItems(state.items, path)
  return items ? commit(state, items) : state
}

function stepBack(state: History, keepForRedo: boolean): History {
  const previous = state.past.at(-1)
  if (!previous) return state
  return {
    items: previous,
    past: state.past.slice(0, -1),
    future: keepForRedo ? [state.items, ...state.future] : state.future,
  }
}

function stepForward(state: History): History {
  const [next, ...rest] = state.future
  if (!next) return state
  return { items: next, past: [...state.past, state.items], future: rest }
}

export function historyReducer(state: History, action: HistoryAction): History {
  switch (action.type) {
    case 'add':
      return commit(state, [...state.items, action.item])
    case 'replace':
      return replace(state, action.old, action.next)
    case 'reorder':
      return reorder(state, action.item, action.to)
    case 'erase':
      return erase(state, action.path)
    case 'clear':
      return state.items.length ? commit(state, []) : state
    case 'drop':
      return stepBack(state, false)
    case 'undo':
      return stepBack(state, true)
    case 'redo':
      return stepForward(state)
  }
}
