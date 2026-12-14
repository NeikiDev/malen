import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'

export type FocusMove = 'next' | 'previous' | 'first' | 'last'

const FOCUSABLE = 'button:not([disabled])'

function focusableIn(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE))
}

function targetIndex(move: FocusMove, current: number, count: number): number {
  if (move === 'first') return 0
  if (move === 'last') return count - 1
  const step = move === 'next' ? 1 : -1
  if (current < 0) return step > 0 ? 0 : count - 1
  return (current + step + count) % count
}

function focusTo(container: HTMLElement, move: FocusMove) {
  const items = focusableIn(container)
  if (items.length === 0) return
  const current = items.indexOf(document.activeElement as HTMLElement)
  items[targetIndex(move, current, items.length)].focus()
}

function restoreFocus(previous: Element | null) {
  if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
}

function tabMove(shiftKey: boolean): FocusMove {
  return shiftKey ? 'previous' : 'next'
}

export function useFocusScope<T extends HTMLElement>(keyMoves: Record<string, FocusMove>) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const previous = document.activeElement
    if (ref.current) focusTo(ref.current, 'first')
    return () => restoreFocus(previous)
  }, [])

  const onKeyDown = (event: KeyboardEvent<T>) => {
    const move = event.key === 'Tab' ? tabMove(event.shiftKey) : keyMoves[event.key]
    if (!move || !ref.current) return
    event.preventDefault()
    focusTo(ref.current, move)
  }

  return { ref, onKeyDown }
}
