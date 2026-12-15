import { shapePoints, traceShape } from './shapes'
import { PALETTE, PAPER } from './theme'
import type { Eraser, ImageItem, Item, Point, Rect, ShapeItem, Stroke, TextItem, Theme } from './types'

const FONT_FAMILY = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", sans-serif'
const EXPORT_SCALE = 2
const EXPORT_MAX_SIDE = 4096
const EXPORT_PADDING = 24
const CULL_MARGIN = 16
const TEXT_OVERHANG = 0.25
const SCRATCH_PADDING = 2
const ERASER_STYLE = '#000'

export const LINE_HEIGHT = 1.3

export function textFont(size: number): string {
  return `500 ${size}px ${FONT_FAMILY}`
}

let measureContext: CanvasRenderingContext2D | null = null

function measureLine(line: string, size: number): number {
  measureContext ??= document.createElement('canvas').getContext('2d')
  if (!measureContext) return line.length * size * 0.6
  measureContext.font = textFont(size)
  return measureContext.measureText(line).width
}

export function textBounds(item: Pick<TextItem, 'x' | 'y' | 'text' | 'size'>): Rect {
  const lines = item.text.split('\n')
  const widths = lines.map((line) => measureLine(line, item.size))
  return {
    x: item.x,
    y: item.y,
    w: Math.max(...widths),
    h: lines.length * item.size * LINE_HEIGHT,
  }
}

export function lineBounds(points: Point[], width: number): Rect {
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const half = width / 2
  const left = Math.min(...xs) - half
  const top = Math.min(...ys) - half
  return {
    x: left,
    y: top,
    w: Math.max(...xs) + half - left,
    h: Math.max(...ys) + half - top,
  }
}

function union(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  }
}

function inflate(rect: Rect, by: number): Rect {
  return { x: rect.x - by, y: rect.y - by, w: rect.w + by * 2, h: rect.h + by * 2 }
}

function measureItem(item: Item): Rect {
  switch (item.kind) {
    case 'text':
      return textBounds(item)
    case 'image':
      return item
    case 'shape':
      return lineBounds(shapePoints(item), item.width)
    case 'stroke':
      return lineBounds(item.points, item.width)
  }
}

const boundsCache = new WeakMap<Item, Rect>()

export function itemBounds(item: Item): Rect {
  const cached = boundsCache.get(item)
  if (cached) return cached
  const bounds = measureItem(item)
  boundsCache.set(item, bounds)
  return bounds
}

export function overlaps(a: Rect, b: Rect, margin = CULL_MARGIN): boolean {
  const horizontal = a.x <= b.x + b.w + margin && a.x + a.w >= b.x - margin
  const vertical = a.y <= b.y + b.h + margin && a.y + a.h >= b.y - margin
  return horizontal && vertical
}

export function contentBounds(items: Item[]): Rect | null {
  if (!items.length) return null
  return inflate(items.map(itemBounds).reduce(union), EXPORT_PADDING)
}

export function contains(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h
}

function beginLine(ctx: CanvasRenderingContext2D, width: number, style: string) {
  ctx.strokeStyle = style
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
}

function tracePoints(ctx: CanvasRenderingContext2D, points: Point[]) {
  const last = points[points.length - 1]
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2
    const midY = (points[i].y + points[i + 1].y) / 2
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY)
  }
  ctx.lineTo(last.x + 0.01, last.y)
}

function strokePath(ctx: CanvasRenderingContext2D, line: Pick<Stroke, 'points' | 'width'>, style: string) {
  beginLine(ctx, line.width, style)
  tracePoints(ctx, line.points)
  ctx.stroke()
}

function cutEraser(ctx: CanvasRenderingContext2D, eraser: Eraser) {
  if (eraser.kind === 'path') return strokePath(ctx, eraser, ERASER_STYLE)
  const { x, y, w, h } = eraser.area
  ctx.fillStyle = ERASER_STYLE
  ctx.fillRect(x, y, w, h)
}

export function drawEraser(ctx: CanvasRenderingContext2D, eraser: Eraser) {
  ctx.globalCompositeOperation = 'destination-out'
  cutEraser(ctx, eraser)
  ctx.globalCompositeOperation = 'source-over'
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, theme: Theme) {
  strokePath(ctx, stroke, PALETTE[theme][stroke.color])
}

type TextLayout = { baseline: CanvasTextBaseline; offset: number }

function textLayout(ctx: CanvasRenderingContext2D, item: TextItem, lineHeight: number): TextLayout {
  const metrics = ctx.measureText(item.text)
  const ascent = metrics.fontBoundingBoxAscent
  const descent = metrics.fontBoundingBoxDescent
  if (!Number.isFinite(ascent + descent)) return { baseline: 'middle', offset: lineHeight / 2 }
  return { baseline: 'alphabetic', offset: (lineHeight - (ascent + descent)) / 2 + ascent }
}

function drawText(ctx: CanvasRenderingContext2D, item: TextItem, theme: Theme) {
  const lineHeight = item.size * LINE_HEIGHT
  ctx.fillStyle = PALETTE[theme][item.color]
  ctx.font = textFont(item.size)
  const layout = textLayout(ctx, item, lineHeight)
  ctx.textBaseline = layout.baseline
  item.text.split('\n').forEach((line, index) => {
    ctx.fillText(line, item.x, item.y + index * lineHeight + layout.offset)
  })
}

function drawShape(ctx: CanvasRenderingContext2D, shape: ShapeItem, theme: Theme) {
  beginLine(ctx, shape.width, PALETTE[theme][shape.color])
  traceShape(ctx, shape)
  ctx.stroke()
}

function drawImage(ctx: CanvasRenderingContext2D, image: ImageItem) {
  ctx.drawImage(image.bitmap, image.x, image.y, image.w, image.h)
}

function drawPlain(ctx: CanvasRenderingContext2D, item: Item, theme: Theme) {
  switch (item.kind) {
    case 'text':
      return drawText(ctx, item, theme)
    case 'image':
      return drawImage(ctx, item)
    case 'shape':
      return drawShape(ctx, item, theme)
    case 'stroke':
      return drawStroke(ctx, item, theme)
  }
}

let scratchContext: CanvasRenderingContext2D | null = null

function scratch(): CanvasRenderingContext2D | null {
  scratchContext ??= document.createElement('canvas').getContext('2d')
  return scratchContext
}

function drawingBounds(item: Item): Rect {
  const bounds = itemBounds(item)
  if (item.kind !== 'text') return bounds
  return inflate(bounds, item.size * TEXT_OVERHANG)
}

function devicePixels(ctx: CanvasRenderingContext2D, item: Item): Rect | null {
  const matrix = ctx.getTransform()
  const box = drawingBounds(item)
  const start = matrix.transformPoint({ x: box.x, y: box.y })
  const end = matrix.transformPoint({ x: box.x + box.w, y: box.y + box.h })
  const left = Math.max(0, Math.floor(start.x) - SCRATCH_PADDING)
  const top = Math.max(0, Math.floor(start.y) - SCRATCH_PADDING)
  const right = Math.min(ctx.canvas.width, Math.ceil(end.x) + SCRATCH_PADDING)
  const bottom = Math.min(ctx.canvas.height, Math.ceil(end.y) + SCRATCH_PADDING)
  if (right <= left || bottom <= top) return null
  return { x: left, y: top, w: right - left, h: bottom - top }
}

function growCanvas(canvas: HTMLCanvasElement, area: Rect) {
  if (canvas.width < area.w) canvas.width = area.w
  if (canvas.height < area.h) canvas.height = area.h
}

function beginScratch(layer: CanvasRenderingContext2D, area: Rect, matrix: DOMMatrix) {
  growCanvas(layer.canvas, area)
  layer.save()
  layer.setTransform(1, 0, 0, 1, 0, 0)
  layer.clearRect(0, 0, area.w, area.h)
  layer.beginPath()
  layer.rect(0, 0, area.w, area.h)
  layer.clip()
  layer.setTransform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e - area.x, matrix.f - area.y)
}

function blit(ctx: CanvasRenderingContext2D, layer: CanvasRenderingContext2D, area: Rect, matrix: DOMMatrix) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(layer.canvas, 0, 0, area.w, area.h, area.x, area.y, area.w, area.h)
  ctx.setTransform(matrix)
}

function drawErased(ctx: CanvasRenderingContext2D, item: Item, erasers: Eraser[], theme: Theme) {
  const layer = scratch()
  if (!layer) return drawPlain(ctx, item, theme)
  const area = devicePixels(ctx, item)
  if (!area) return
  const matrix = ctx.getTransform()
  beginScratch(layer, area, matrix)
  drawPlain(layer, item, theme)
  for (const eraser of erasers) drawEraser(layer, eraser)
  layer.restore()
  blit(ctx, layer, area, matrix)
}

function drawItem(ctx: CanvasRenderingContext2D, item: Item, theme: Theme) {
  const erasers = item.erasers
  if (erasers?.length) return drawErased(ctx, item, erasers, theme)
  drawPlain(ctx, item, theme)
}

export function drawItems(ctx: CanvasRenderingContext2D, items: Item[], theme: Theme) {
  for (const item of items) drawItem(ctx, item, theme)
}

export function drawVisibleItems(
  ctx: CanvasRenderingContext2D,
  items: Item[],
  theme: Theme,
  view: Rect,
  hidden: readonly (Item | null)[] = [],
) {
  for (const item of items) {
    if (hidden.includes(item) || !overlaps(itemBounds(item), view)) continue
    drawItem(ctx, item, theme)
  }
}

export function renderRegion(items: Item[], region: Rect, theme: Theme): HTMLCanvasElement {
  const scale = Math.min(EXPORT_SCALE, EXPORT_MAX_SIDE / Math.max(region.w, region.h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(region.w * scale))
  canvas.height = Math.max(1, Math.round(region.h * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.setTransform(scale, 0, 0, scale, -region.x * scale, -region.y * scale)
  drawVisibleItems(ctx, items, theme, region)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = PAPER[theme]
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return canvas
}
