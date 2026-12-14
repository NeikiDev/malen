(function () {
  'use strict'

  const STORAGE_KEY = 'malen-theme'
  const PAPER = { light: '#f7f4ed', dark: '#16171a' }

  function readStoredTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
  }

  function initialTheme() {
    const stored = readStoredTheme()
    if (stored === 'light' || stored === 'dark') return stored
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  const theme = initialTheme()
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAPER[theme])
})()
