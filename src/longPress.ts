import { useEffect, useRef } from 'react'
import { distance } from './camera'
import type { Point } from './types'

const LONG_PRESS_MS = 500
const LONG_PRESS_POINTERS = ['touch', 'pen']

export function useLongPress(slop: number, onFire: (at: Point) => void) {
  const timer = useRef(0)
  const start = useRef<Point | null>(null)
  const fire = useRef(onFire)
  fire.current = onFire

  const cancel = () => {
    window.clearTimeout(timer.current)
    start.current = null
  }

  const begin = (at: Point, pointerType: string) => {
    cancel()
    if (!LONG_PRESS_POINTERS.includes(pointerType)) return
    start.current = at
    timer.current = window.setTimeout(() => {
      start.current = null
      fire.current(at)
    }, LONG_PRESS_MS)
  }

  const track = (at: Point) => {
    if (start.current && distance(at, start.current) > slop) cancel()
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return { begin, track, cancel }
}
