import { itemBounds, lineBounds, overlaps } from './render'
import type { Eraser, ImageItem, Item, Point, Rect, TextItem } from './types'

function eraserBounds(eraser: Eraser): Rect {
  if (eraser.kind === 'area') return eraser.area
  return lineBounds(eraser.points, eraser.width)
}

function isHit(item: Item, bounds: Rect): boolean {
  return overlaps(itemBounds(item), bounds, 0)
}

function encloses(outer: Rect, inner: Rect): boolean {
  const horizontal = inner.x >= outer.x && inner.x + inner.w <= outer.x + outer.w
  const vertical = inner.y >= outer.y && inner.y + inner.h <= outer.y + outer.h
  return horizontal && vertical
}

function withEraser(item: Item, eraser: Eraser): Item {
  return { ...item, erasers: [...(item.erasers ?? []), eraser] }
}

function applyEraser(item: Item, eraser: Eraser, bounds: Rect): Item[] {
  if (!isHit(item, bounds)) return [item]
  if (eraser.kind === 'area' && encloses(eraser.area, itemBounds(item))) return []
  return [withEraser(item, eraser)]
}

export function erasesAny(items: Item[], eraser: Eraser): boolean {
  const bounds = eraserBounds(eraser)
  return items.some((item) => isHit(item, bounds))
}

export function eraseItems(items: Item[], eraser: Eraser): Item[] | null {
  if (!erasesAny(items, eraser)) return null
  const bounds = eraserBounds(eraser)
  return items.flatMap((item) => applyEraser(item, eraser, bounds))
}

function shiftPoint(point: Point, dx: number, dy: number): Point {
  return { x: point.x + dx, y: point.y + dy }
}

function shiftRect(rect: Rect, dx: number, dy: number): Rect {
  return { x: rect.x + dx, y: rect.y + dy, w: rect.w, h: rect.h }
}

function shiftEraser(eraser: Eraser, dx: number, dy: number): Eraser {
  if (eraser.kind === 'area') return { kind: 'area', area: shiftRect(eraser.area, dx, dy) }
  return { kind: 'path', width: eraser.width, points: eraser.points.map((point) => shiftPoint(point, dx, dy)) }
}

export function moveItemTo<T extends TextItem | ImageItem>(item: T, x: number, y: number): T {
  if (!item.erasers) return { ...item, x, y }
  const dx = x - item.x
  const dy = y - item.y
  return { ...item, x, y, erasers: item.erasers.map((eraser) => shiftEraser(eraser, dx, dy)) }
}
