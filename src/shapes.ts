import type { Point, ShapeItem } from './types'

const HEAD_ANGLE = Math.PI / 6
const SNAP_STEP = Math.PI / 4

function arrowHead(shape: ShapeItem): Point[] {
  const { from, to, width } = shape
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  const size = Math.min(width * 3 + 8, length / 2)
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  return [-1, 1].map((side) => ({
    x: to.x - size * Math.cos(angle + side * HEAD_ANGLE),
    y: to.y - size * Math.sin(angle + side * HEAD_ANGLE),
  }))
}

export function shapePoints(shape: ShapeItem): Point[] {
  if (shape.shape === 'rect') return [shape.from, shape.to]
  return [shape.from, shape.to, ...arrowHead(shape)]
}

function traceArrow(ctx: CanvasRenderingContext2D, shape: ShapeItem) {
  const { from, to } = shape
  const [left, right] = arrowHead(shape)
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.moveTo(left.x, left.y)
  ctx.lineTo(to.x, to.y)
  ctx.lineTo(right.x, right.y)
}

export function traceShape(ctx: CanvasRenderingContext2D, shape: ShapeItem) {
  if (shape.shape === 'arrow') {
    traceArrow(ctx, shape)
    return
  }
  const { from, to } = shape
  ctx.rect(from.x, from.y, to.x - from.x, to.y - from.y)
}

export function snapLine(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  const angle = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / SNAP_STEP) * SNAP_STEP
  return { x: from.x + length * Math.cos(angle), y: from.y + length * Math.sin(angle) }
}
