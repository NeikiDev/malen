import { itemBounds, lineBounds, overlaps } from './render'
import type { EraserPath, ImageItem, Item, Point, Rect, TextItem } from './types'

function eraserArea(path: EraserPath): Rect {
  return lineBounds(path.points, path.width)
}

function isHit(item: Item, area: Rect): boolean {
  return overlaps(itemBounds(item), area, 0)
}

function withEraser(item: Item, path: EraserPath): Item {
  return { ...item, erasers: [...(item.erasers ?? []), path] }
}

export function erasesAny(items: Item[], path: EraserPath): boolean {
  const area = eraserArea(path)
  return items.some((item) => isHit(item, area))
}

export function eraseItems(items: Item[], path: EraserPath): Item[] | null {
  if (!erasesAny(items, path)) return null
  const area = eraserArea(path)
  return items.map((item) => (isHit(item, area) ? withEraser(item, path) : item))
}

function shiftPoint(point: Point, dx: number, dy: number): Point {
  return { x: point.x + dx, y: point.y + dy }
}

function shiftPath(path: EraserPath, dx: number, dy: number): EraserPath {
  return { width: path.width, points: path.points.map((point) => shiftPoint(point, dx, dy)) }
}

export function moveItemTo<T extends TextItem | ImageItem>(item: T, x: number, y: number): T {
  if (!item.erasers) return { ...item, x, y }
  const dx = x - item.x
  const dy = y - item.y
  return { ...item, x, y, erasers: item.erasers.map((path) => shiftPath(path, dx, dy)) }
}
