import { useEffect } from 'react'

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
 * URLs English. The UI language follows the URL, and the pages render once
 * it matches, so no page ever shows in the other language.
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
  const redirect = language === 'en' && landing && preferredLanguage() === 'it'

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
  return current === language ? <Outlet /> : null
}
