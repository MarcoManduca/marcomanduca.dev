import { prefersReducedMotion } from './prefersReducedMotion'

/**
 * Whether Level Up counts scrolled steps instead of mouse footprints. On
 * touch screens there is no mouse to walk with (no hover), and under reduced
 * motion the prints never show: there, scrolling through the pages is the
 * walk.
 */
export const stepsByScroll = (): boolean =>
  prefersReducedMotion() ||
  (typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none)').matches)
