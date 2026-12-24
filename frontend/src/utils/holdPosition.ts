/**
 * Keep an element where it is on screen while the page around it grows, as
 * when images without a size load above it. Lasts until `timeoutMs` or the
 * returned function is called.
 */
export const holdPosition = (
  element: HTMLElement,
  timeoutMs: number,
): (() => void) => {
  if (typeof ResizeObserver === 'undefined') return () => undefined

  let heldTop: number | null = null
  const observer = new ResizeObserver(() => {
    const { top } = element.getBoundingClientRect()
    // The first call comes with the layout the jump has landed on.
    heldTop ??= top
    if (top !== heldTop) window.scrollBy(0, top - heldTop)
  })
  observer.observe(document.body)
  const timer = window.setTimeout(() => observer.disconnect(), timeoutMs)

  return () => {
    observer.disconnect()
    window.clearTimeout(timer)
  }
}
