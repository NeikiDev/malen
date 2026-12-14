const MIN_VISIBLE_MS = 850
const FADE_MS = 250

function fadeOut(loader: HTMLElement) {
  loader.classList.add('loader-hidden')
  window.setTimeout(() => loader.remove(), FADE_MS)
}

export function hideLoader() {
  const loader = document.getElementById('loader')
  if (!loader) return
  const remaining = Math.max(0, MIN_VISIBLE_MS - performance.now())
  window.setTimeout(() => fadeOut(loader), remaining)
}
