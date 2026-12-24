import type { Language } from '@/types'

/**
 * A count with the thousands separator of the page's language: "1,000" or
 * "1.000". Italian drops it on four digits unless asked to group always.
 */
export const formatCount = (value: number, language: Language): string =>
  value.toLocaleString(language, { useGrouping: true })
