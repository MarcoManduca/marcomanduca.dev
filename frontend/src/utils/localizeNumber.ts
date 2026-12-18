import type { Language } from '@/types'

/** A separator between two digits: "0.72", "1,000+" (never "2015–18"). */
const SEPARATOR = /(?<=\d)[.,](?=\d)/g

/**
 * A figure written the English way, with the separators of the page's
 * language: "0.72" → "0,72" and "1,000+" → "1.000+" in Italian.
 */
export const localizeNumber = (value: string, language: Language): string =>
  language === 'it'
    ? value.replace(SEPARATOR, (mark) => (mark === '.' ? ',' : '.'))
    : value
