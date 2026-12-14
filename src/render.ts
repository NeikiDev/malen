import { PALETTE, PAPER } from './theme'
import type { Item, Rect, Stroke, TextItem, Theme } from './types'

const FONT_FAMILY = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", sans-serif'
const EXPORT_SCALE = 2
const EXPORT_MAX_SIDE = 4096
const EXPORT_PADDING = 24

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

function strokeBounds(stroke: Stroke): Rect {
  const xs = stroke.points.map((point) => point.x)
  const ys = stroke.points.map((point) => point.y)
  const half = stroke.width / 2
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

function isVisibleInk(item: Item): boolean {
  return item.kind === 'text' || !item.erase
}

export function contentBounds(items: Item[]): Rect | null {
  const boxes = items
    .filter(isVisibleInk)
    .map((item) => (item.kind === 'text' ? textBounds(item) : strokeBounds(item)))
  if (!boxes.length) return null
  const box = boxes.reduce(union)
  return {
    x: box.x - EXPORT_PADDING,
    y: box.y - EXPORT_PADDING,
    w: box.w + EXPORT_PADDING * 2,
    h: box.h + EXPORT_PADDING * 2,
  }
}

export function contains(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, theme: Theme) {
  const points = stroke.points
  const last = points[points.length - 1]
  ctx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over'
  ctx.strokeStyle = PALETTE[theme][stroke.color]
  ctx.lineWidth = stroke.width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2
    const midY = (points[i].y + points[i + 1].y) / 2
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY)
  }
  ctx.lineTo(last.x + 0.01, last.y)
  ctx.stroke()
}

function drawText(ctx: CanvasRenderingContext2D, item: TextItem, theme: Theme) {
  const lineHeight = item.size * LINE_HEIGHT
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = PALETTE[theme][item.color]
  ctx.font = textFont(item.size)
  ctx.textBaseline = 'middle'
  item.text.split('\n').forEach((line, index) => {
    ctx.fillText(line, item.x, item.y + (index + 0.5) * lineHeight)
  })
}

export function drawItems(ctx: CanvasRenderingContext2D, items: Item[], theme: Theme) {
  for (const item of items) {
    if (item.kind === 'text') drawText(ctx, item, theme)
    else drawStroke(ctx, item, theme)
  }
  ctx.globalCompositeOperation = 'source-over'
}

export function renderRegion(items: Item[], region: Rect, theme: Theme): HTMLCanvasElement {
  const scale = Math.min(EXPORT_SCALE, EXPORT_MAX_SIDE / Math.max(region.w, region.h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(region.w * scale))
  canvas.height = Math.max(1, Math.round(region.h * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.setTransform(scale, 0, 0, scale, -region.x * scale, -region.y * scale)
  drawItems(ctx, items, theme)
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = PAPER[theme]
  ctx.fillRect(region.x, region.y, region.w, region.h)
  return canvas
}
