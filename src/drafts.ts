import { distance } from './camera'
import { snapLine } from './shapes'
import { ERASER_FACTOR, STROKE_WIDTHS } from './theme'
import type { ColorId, Point, ShapeItem, Stroke, Tool } from './types'

export type Draft = Stroke | ShapeItem

export function newDraft(tool: Tool, at: Point, color: ColorId, sizeIndex: number): Draft | null {
  const width = STROKE_WIDTHS[sizeIndex]
  if (tool === 'arrow' || tool === 'rect') {
    return { kind: 'shape', shape: tool, from: at, to: at, color, width }
  }
  if (tool !== 'pen' && tool !== 'eraser') return null
  const erase = tool === 'eraser'
  return { kind: 'stroke', points: [at], color, width: erase ? width * ERASER_FACTOR : width, erase }
}

function appendSamples(points: Point[], samples: Point[], minGap: number) {
  for (const sample of samples) {
    if (distance(points[points.length - 1], sample) >= minGap) points.push(sample)
  }
}

export function extendDraftItem(item: Draft, samples: Point[], straight: boolean, minGap: number) {
  const last = samples[samples.length - 1]
  if (item.kind === 'shape') {
    item.to = last
    return
  }
  if (straight) {
    item.points = [item.points[0], snapLine(item.points[0], last)]
    return
  }
  appendSamples(item.points, samples, minGap)
}
