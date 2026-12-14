import { drawEraser, drawItems, drawVisibleItems } from './render'
import type { Camera, EraserPath, Item, Rect, Theme } from './types'

export type Scene = {
  items: Item[]
  theme: Theme
  camera: Camera
  pixelRatio: number
  hiddenText: Item | null
  hiddenMove: Item | null
}

export type Layer = { canvas: HTMLCanvasElement; scene: Scene | null }

export function createLayer(): Layer {
  return { canvas: document.createElement('canvas'), scene: null }
}

function sameScene(a: Scene, b: Scene): boolean {
  const sameView = a.camera === b.camera && a.pixelRatio === b.pixelRatio && a.theme === b.theme
  const sameHidden = a.hiddenText === b.hiddenText && a.hiddenMove === b.hiddenMove
  return a.items === b.items && sameView && sameHidden
}

function applyCamera(ctx: CanvasRenderingContext2D, scene: Scene) {
  const scale = scene.pixelRatio * scene.camera.zoom
  ctx.setTransform(scale, 0, 0, scale, -scene.camera.x * scale, -scene.camera.y * scale)
}

function clear(ctx: CanvasRenderingContext2D) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
}

function visibleWorld(canvas: HTMLCanvasElement, scene: Scene): Rect {
  const scale = scene.pixelRatio * scene.camera.zoom
  return { x: scene.camera.x, y: scene.camera.y, w: canvas.width / scale, h: canvas.height / scale }
}

function matchSize(canvas: HTMLCanvasElement, width: number, height: number): boolean {
  if (canvas.width === width && canvas.height === height) return false
  canvas.width = width
  canvas.height = height
  return true
}

function renderLayer(layer: Layer, scene: Scene) {
  const ctx = layer.canvas.getContext('2d')
  if (!ctx) return
  clear(ctx)
  applyCamera(ctx, scene)
  const view = visibleWorld(layer.canvas, scene)
  drawVisibleItems(ctx, scene.items, scene.theme, view, [scene.hiddenText, scene.hiddenMove])
  layer.scene = scene
}

function updateLayer(layer: Layer, scene: Scene, width: number, height: number) {
  const resized = matchSize(layer.canvas, width, height)
  if (!resized && layer.scene && sameScene(layer.scene, scene)) return
  renderLayer(layer, scene)
}

export type Overlay = { items: Item[]; eraser: EraserPath | null }

export function paintBoard(canvas: HTMLCanvasElement, layer: Layer, scene: Scene, overlay: Overlay) {
  const ctx = canvas.getContext('2d')
  if (!ctx || !canvas.width || !canvas.height) return
  updateLayer(layer, scene, canvas.width, canvas.height)
  clear(ctx)
  ctx.drawImage(layer.canvas, 0, 0)
  applyCamera(ctx, scene)
  drawItems(ctx, overlay.items, scene.theme)
  if (overlay.eraser) drawEraser(ctx, overlay.eraser)
}
