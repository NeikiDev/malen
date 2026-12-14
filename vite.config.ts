import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function gitShortHash() {
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return ''
  }
}

function appVersion() {
  const commit = process.env.WORKERS_CI_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA || gitShortHash()
  return (commit || 'dev').slice(0, 7)
}

process.env.VITE_APP_VERSION = appVersion()

export default defineConfig({
  plugins: [react()],
})
