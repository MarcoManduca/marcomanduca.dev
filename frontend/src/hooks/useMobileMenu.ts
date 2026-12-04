import { useCallback, useEffect, useRef, useState } from 'react'

import { useLocation } from 'react-router'

/**
 * Open/close state and accessibility behaviour of a disclosure menu.
 *
 * - Escape closes the menu and returns focus to the toggle button.
 * - A click outside `containerRef` or a route change closes it.
 * - Opening moves focus to the first link inside `menuRef`.
 */
export const useMobileMenu = () => {
  const { pathname } = useLocation()
  // The page the menu was opened on: it is open only while that page shows,
  // so a route change closes it with no effect to run.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const containerRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  const setOpen = useCallback(
    (next: boolean) => setOpenOn(next ? pathname : null),
    [pathname],
  )
  const close = useCallback(() => setOpen(false), [setOpen])
  const toggle = useCallback(() => setOpen(!open), [setOpen, open])

  useEffect(() => {
    if (!open) return

    menuRef.current?.querySelector<HTMLElement>('a[href]')?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!containerRef.current?.contains(target)) setOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [open, setOpen])

  return { open, toggle, close, containerRef, menuRef, toggleRef }
}
