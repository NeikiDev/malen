function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no image'))), 'image/png')
  })
}

export async function copyCanvas(canvas: HTMLCanvasElement): Promise<boolean> {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return false
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob(canvas) })])
    return true
  } catch {
    return false
  }
}

export function downloadCanvas(canvas: HTMLCanvasElement) {
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = 'skizze.png'
  link.click()
}
