import type { Language } from '@/types'

/** Where i18next caches the last language shown (see src/i18n). */
export const LANGUAGE_STORAGE_KEY = 'i18nextLng'

const toLanguage = (value: string | null | undefined): Language | null => {
  if (!value) return null
  return value.toLowerCase().startsWith('it') ? 'it' : 'en'
}

/**
 * The visitor's language before any URL says otherwise: the last language
 * shown on this device, else the browser's, else English.
 */
export const preferredLanguage = (): Language => {
  let stored: string | null = null
  try {
    stored = localStorage.getItem(LANGUAGE_STORAGE_KEY)
  } catch {
    // Storage blocked: fall back to the browser language.
  }
  return toLanguage(stored) ?? toLanguage(navigator.language) ?? 'en'
}
