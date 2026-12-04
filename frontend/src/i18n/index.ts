import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'

import en from './locales/en.json'
import it from './locales/it.json'

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      it: { translation: it },
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'it'],
    nonExplicitSupportedLngs: true,
    interpolation: {
      escapeValue: false,
    },
    // The URL decides on the public pages (`/it/...` is Italian, see
    // routes/LanguageScope); elsewhere (admin) the last language shown on
    // this device, else the browser's.
    detection: {
      order: ['path', 'localStorage', 'navigator'],
      lookupFromPathIndex: 0,
      caches: ['localStorage'],
    },
  })

// Keep <html lang> in sync so CSS auto-hyphenation uses the right dictionary
// (and for accessibility / SEO).
const syncHtmlLang = (lng: string) => {
  document.documentElement.lang = lng.startsWith('it') ? 'it' : 'en'
}

syncHtmlLang(i18n.language)
i18n.on('languageChanged', syncHtmlLang)

export default i18n
