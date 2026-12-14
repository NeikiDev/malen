import { toWorld } from './camera'
import type { Camera, ImageItem, Point } from './types'

const MAX_BITMAP_SIDE = 4096
const VIEWPORT_FIT = 0.7

export function firstImageFile(files: FileList | null | undefined): File | null {
  if (!files) return null
  return Array.from(files).find((file) => file.type.startsWith('image/')) ?? null
}

async function shrinkBitmap(bitmap: ImageBitmap): Promise<ImageBitmap> {
  const scale = MAX_BITMAP_SIDE / Math.max(bitmap.width, bitmap.height)
  if (scale >= 1) return bitmap
  const resized = await createImageBitmap(bitmap, {
    resizeWidth: Math.round(bitmap.width * scale),
    resizeHeight: Math.round(bitmap.height * scale),
    resizeQuality: 'high',
  })
  bitmap.close()
  return resized
}

export async function loadImage(file: File): Promise<ImageBitmap | null> {
  try {
    return await shrinkBitmap(await createImageBitmap(file))
  } catch {
    return null
  }
}

function viewportCenter(): Point {
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
}

export function placeImage(bitmap: ImageBitmap, camera: Camera, at: Point = viewportCenter()): ImageItem {
  const maxWidth = (window.innerWidth * VIEWPORT_FIT) / camera.zoom
  const maxHeight = (window.innerHeight * VIEWPORT_FIT) / camera.zoom
  const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height)
  const w = bitmap.width * scale
  const h = bitmap.height * scale
  const center = toWorld(camera, at)
  return { kind: 'image', x: center.x - w / 2, y: center.y - h / 2, w, h, bitmap }
}
