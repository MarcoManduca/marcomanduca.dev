import { useEffect, useRef } from 'react'

import { useLocation } from 'react-router'

import { splitLocale } from '@/utils/localePath'

/**
 * Move focus to the element `id` (the page's <main>) after in-app
 * navigation, like a full page load resets it: keyboard and screen-reader
 * users then start on the new page instead of a link that may be gone. Not
 * on first load (the browser handles it), not on a language switch (same
 * page, the reader stays on the switcher), not for hash links (ScrollToTop
 * brings the target into view), and without scrolling (ScrollToTop owns the
 * scroll position).
 */
export const useFocusOnNavigate = (id: string): void => {
  const { pathname, hash } = useLocation()
  const { path } = splitLocale(pathname)
  const previousPath = useRef(path)

  useEffect(() => {
    if (previousPath.current === path) return
    previousPath.current = path
    if (hash) return
    document.getElementById(id)?.focus({ preventScroll: true })
  }, [id, path, hash])
}
