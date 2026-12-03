import type { Language } from '@/types'

/**
 * URL prefix of the Italian pages. English pages keep the unprefixed URLs
 * (and are the x-default), so links shared before the split still work.
 */
export const IT_PREFIX = '/it'

/** A public page path in `language`: `/projects` is `/it/projects` in Italian. */
export const localePath = (path: string, language: Language): string => {
  if (language === 'en') return path
  return path === '/' ? IT_PREFIX : `${IT_PREFIX}${path}`
}

/** Split a URL path into its language and the language-neutral page path. */
export const splitLocale = (
  pathname: string,
): { language: Language; path: string } => {
  if (pathname === IT_PREFIX || pathname.startsWith(`${IT_PREFIX}/`)) {
    return { language: 'it', path: pathname.slice(IT_PREFIX.length) || '/' }
  }
  return { language: 'en', path: pathname }
}
