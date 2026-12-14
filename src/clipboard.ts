const FILE_NAME = 'skizze.png'
const PNG = 'image/png'

export type ShareResult = 'shared' | 'cancelled' | 'failed'

const encoded = new WeakMap<HTMLCanvasElement, Promise<Blob>>()

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no image'))), PNG)
  })
}

function pngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const cached = encoded.get(canvas)
  if (cached) return cached
  const blob = toBlob(canvas)
  encoded.set(canvas, blob)
  return blob
}

function pngFile(blob: Blob): File {
  return new File([blob], FILE_NAME, { type: PNG })
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

export function preparePng(canvas: HTMLCanvasElement) {
  pngBlob(canvas).catch(() => null)
}

export function canShareFiles(): boolean {
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false
  try {
    return navigator.canShare({ files: [pngFile(new Blob([], { type: PNG }))] })
  } catch {
    return false
  }
}

export async function shareCanvas(canvas: HTMLCanvasElement): Promise<ShareResult> {
  try {
    const files = [pngFile(await pngBlob(canvas))]
    if (!navigator.canShare?.({ files })) return 'failed'
    await navigator.share({ files })
    return 'shared'
  } catch (error) {
    return isAbort(error) ? 'cancelled' : 'failed'
  }
}

export async function copyCanvas(canvas: HTMLCanvasElement): Promise<boolean> {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return false
  try {
    await navigator.clipboard.write([new ClipboardItem({ [PNG]: pngBlob(canvas) })])
    return true
  } catch {
    return false
  }
}

export function downloadCanvas(canvas: HTMLCanvasElement) {
  const link = document.createElement('a')
  link.href = canvas.toDataURL(PNG)
  link.download = FILE_NAME
  link.click()
}
