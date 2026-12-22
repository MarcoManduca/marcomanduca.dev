import { useEffect, useState } from 'react'

import { Navigate, Outlet, useLocation } from 'react-router'

import { useLanguage } from '@/hooks/useLanguage'
import type { Language } from '@/types'
import { localePath } from '@/utils/localePath'
import { preferredLanguage } from '@/utils/preferredLanguage'

interface LanguageScopeProps {
  /** The language of every page below: the URL decides it. */
  language: Language
}

/**
 * The public pages of one language: `/it/...` are Italian, the unprefixed
 * URLs English. The UI language follows the URL, and the first page renders
 * once it matches, so no visit starts in the other language. From then on the
 * page stays mounted while the language changes under it: emptying it, even
 * for an instant, would lose the scroll position.
 *
 * A visitor who lands on an English URL but prefers Italian (the last
 * language shown on this device, else the browser's) is sent to the Italian
 * page once, on arrival. Links inside the site never redirect, and Italian
 * URLs are never redirected: they were asked for explicitly.
 */
export const LanguageScope = ({ language }: LanguageScopeProps) => {
  const { language: current, setLanguage } = useLanguage()
  const { pathname, search, hash, key } = useLocation()
  const landing = key === 'default'
  // A page has been shown: from now on only the URL decides the language.
  const [started, setStarted] = useState(false)
  const redirect =
    !started && language === 'en' && landing && preferredLanguage() === 'it'
  if (!started && !redirect && current === language) setStarted(true)

  // An effect, not a layout effect: react-i18next subscribes to language
  // changes in an effect of its own (inside useLanguage, so it runs first).
  useEffect(() => {
    if (!redirect && current !== language) setLanguage(language)
  }, [redirect, current, language, setLanguage])

  if (redirect) {
    return (
      <Navigate to={`${localePath(pathname, 'it')}${search}${hash}`} replace />
    )
  }
  return started ? <Outlet /> : null
}
