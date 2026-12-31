import { useRef, type MouseEvent, type PointerEvent } from 'react'

/** Two taps of a finger closer than this are one double tap: a touch browser may report each as a first click. */
const DOUBLE_TAP_MS = 400

/**
 * Sprout's button takes a click and a double-click. The first click of a
 * double acts at once, so no single click ever waits; the second then
 * finishes from where the first one left things.
 */
export function useTwoPress(first: () => void, second: () => void): { readonly onPointerDown: (e: PointerEvent) => void; readonly onKeyDown: () => void; readonly onClick: (e: MouseEvent) => void } {
  /** The last single tap of a finger, on the page's clock; none for a mouse, whose clicks the browser counts. */
  const tapped = useRef<number | null>(null)
  const touch = useRef(false)
  return {
    onPointerDown: (e) => {
      touch.current = e.pointerType === 'touch'
    },
    onKeyDown: () => {
      touch.current = false
    },
    onClick: (e) => {
      if (e.detail > 2) return
      const twice = e.detail === 2 || (touch.current && tapped.current !== null && e.timeStamp - tapped.current < DOUBLE_TAP_MS)
      tapped.current = touch.current && !twice ? e.timeStamp : null
      if (twice) second()
      else first()
    },
  }
}
