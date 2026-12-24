import { useLayoutEffect } from 'react'

import { useLocation } from 'react-router'

import { useHoldHashTarget } from '@/hooks/useHoldHashTarget'
import { splitLocale } from '@/utils/localePath'
import { onReaderAction } from '@/utils/onReaderAction'
import { whenElementAppears } from '@/utils/whenElementAppears'

/** How long a hash target may take to render (lazy page + API data). */
const HASH_TARGET_WAIT_MS = 5000

/**
 * Reset the scroll position on route changes, like a full page load would.
 * The same page in the other language keeps its scroll position.
 *
 * When the URL carries a hash (e.g. `/projects/deep-layers#lab`) the matching
 * element is scrolled into view instead, also when it only renders after the
 * lazy page chunk and its data arrive, and is kept there while images load.
 */
export const ScrollToTop = () => {
  const { pathname, hash } = useLocation()
  const { path } = splitLocale(pathname)
  useHoldHashTarget()

  // Before paint: a view transition measures the new page where it will be
  // seen, so a cover off screen until the scroll would not be animated.
  useLayoutEffect(() => {
    const id = hash.slice(1)
    if (!id || !document.getElementById(id)) window.scrollTo(0, 0)
    if (!id) return

    const cancel = whenElementAppears(
      id,
      (target) => target.scrollIntoView(),
      HASH_TARGET_WAIT_MS,
    )
    const cleanUp = onReaderAction(cancel)
    return () => {
      cancel()
      cleanUp()
    }
    // Only a path change is a new page; hash-only changes are in-page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path])

  return null
}
