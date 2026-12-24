const READER_EVENTS = ['wheel', 'pointerdown', 'touchstart', 'keydown'] as const

/**
 * Call `stop` when the reader scrolls, presses or types: from then on, moving
 * the page would only get in the way. Returns the clean-up.
 */
export const onReaderAction = (stop: () => void): (() => void) => {
  READER_EVENTS.forEach((type) =>
    window.addEventListener(type, stop, { once: true, passive: true }),
  )
  return () =>
    READER_EVENTS.forEach((type) => window.removeEventListener(type, stop))
}
