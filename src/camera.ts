import type { Camera, Point } from './types'

const MIN_ZOOM = 0.2
const MAX_ZOOM = 8

export const START_CAMERA: Camera = { x: 0, y: 0, zoom: 1 }

export function toWorld(camera: Camera, screen: Point): Point {
  return {
    x: camera.x + screen.x / camera.zoom,
    y: camera.y + screen.y / camera.zoom,
  }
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

export function zoomAt(camera: Camera, screen: Point, factor: number): Camera {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, camera.zoom * factor))
  const anchor = toWorld(camera, screen)
  return {
    zoom,
    x: anchor.x - screen.x / zoom,
    y: anchor.y - screen.y / zoom,
  }
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
