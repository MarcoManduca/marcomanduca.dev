import { useCallback } from 'react'

import { localePath } from '@/utils/localePath'

import { useLanguage } from './useLanguage'

/**
 * Turn a site path into the current language's URL (`/projects` becomes
 * `/it/projects` on the Italian pages). Other targets pass through.
 */
export const useLocalePath = () => {
  const { language } = useLanguage()

  return useCallback(
    (path: string) =>
      path.startsWith('/') ? localePath(path, language) : path,
    [language],
  )
}
