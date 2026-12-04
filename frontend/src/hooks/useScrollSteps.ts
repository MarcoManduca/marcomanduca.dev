import { useEffect } from 'react'

import { leaveFootprint } from '@/store/gameSlice'
import { useAppDispatch } from '@/store/hooks'
import { stepsByScroll } from '@/utils/stepsByScroll'

/** Scrolled pixels that make one step towards Level Up. */
export const SCROLL_STRIDE = 60

/**
 * The touch-screen walk towards Level Up: where the mouse footprints cannot
 * show (see `stepsByScroll`), every `SCROLL_STRIDE` pixels scrolled, up or
 * down, count as one footprint. A jump longer than the viewport is not a
 * walk but a programmatic scroll (route change, in-page link) and is skipped.
 */
export const useScrollSteps = () => {
  const dispatch = useAppDispatch()

  useEffect(() => {
    if (!stepsByScroll()) return
    let lastY = window.scrollY
    let travelled = 0

    const onScroll = () => {
      const delta = Math.abs(window.scrollY - lastY)
      lastY = window.scrollY
      if (delta > window.innerHeight) return
      travelled += delta
      while (travelled >= SCROLL_STRIDE) {
        travelled -= SCROLL_STRIDE
        dispatch(leaveFootprint())
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [dispatch])
}
