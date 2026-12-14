import type { ColorId, Theme } from './types'

export const COLOR_IDS: ColorId[] = ['ink', 'red', 'orange', 'green', 'blue', 'purple']

export const COLOR_NAMES: Record<ColorId, string> = {
  ink: 'Tinte',
  red: 'Rot',
  orange: 'Orange',
  green: 'Grün',
  blue: 'Blau',
  purple: 'Lila',
}

export const PALETTE: Record<Theme, Record<ColorId, string>> = {
  light: {
    ink: '#1d1d1f',
    red: '#d93a2b',
    orange: '#e07b00',
    green: '#1a8f4c',
    blue: '#1f6feb',
    purple: '#8b3fd9',
  },
  dark: {
    ink: '#f2f0ea',
    red: '#ff6b5e',
    orange: '#ffa63d',
    green: '#4cd080',
    blue: '#5aa2ff',
    purple: '#c08bff',
  },
}

export const PAPER: Record<Theme, string> = {
  light: '#f7f4ed',
  dark: '#16171a',
}

export const STROKE_WIDTHS = [2.5, 5, 10]
export const TEXT_SIZES = [16, 22, 34]
export const ERASER_FACTOR = 5

const STORAGE_KEY = 'malen-theme'

function readStoredTheme(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function storeTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    return
  }
}

export function initialTheme(): Theme {
  const stored = readStoredTheme()
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAPER[theme])
  storeTheme(theme)
}
