import type { Camera, Point, Rect } from './types'

export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 8

export const START_CAMERA: Camera = { x: 0, y: 0, zoom: 1 }

export function viewportCenter(): Point {
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
}

export function toWorld(camera: Camera, screen: Point): Point {
  return {
    x: camera.x + screen.x / camera.zoom,
    y: camera.y + screen.y / camera.zoom,
  }
}

export function toWorldRect(camera: Camera, screen: Rect): Rect {
  const origin = toWorld(camera, screen)
  return { x: origin.x, y: origin.y, w: screen.w / camera.zoom, h: screen.h / camera.zoom }
}

export function toScreen(camera: Camera, world: Point): Point {
  return {
    x: (world.x - camera.x) * camera.zoom,
    y: (world.y - camera.y) * camera.zoom,
  }
}

export function panBy(camera: Camera, dx: number, dy: number): Camera {
  return {
    ...camera,
    x: camera.x + dx / camera.zoom,
    y: camera.y + dy / camera.zoom,
  }
}

export function zoomTo(camera: Camera, screen: Point, target: number): Camera {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, target))
  const anchor = toWorld(camera, screen)
  return {
    zoom,
    x: anchor.x - screen.x / zoom,
    y: anchor.y - screen.y / zoom,
  }
}

export function zoomAt(camera: Camera, screen: Point, factor: number): Camera {
  return zoomTo(camera, screen, camera.zoom * factor)
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
