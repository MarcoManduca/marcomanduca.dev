import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router'

import profile from '@/data/profile.json'
import { useLanguage } from '@/hooks/useLanguage'
import type { Language } from '@/types'
import { SITE_URL } from '@/utils/env'
import { localePath, splitLocale } from '@/utils/localePath'

interface SeoProps {
  title?: string
  description: string
  type?: 'website' | 'article'
  image?: string
  /** Keep the page out of search indexes (e.g. 404 pages). */
  noindex?: boolean
}

const SITE_NAME = profile.siteName

/** Home title; other pages read `<title> — <name>` (see prerender/html.mjs). */
const HOME_TITLE = `${profile.name} — ${profile.role}`

/** Default 1200x630 share image, shipped from `public/`. */
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`

/** OpenGraph locales, aligned with the date locales used by `formatDate`. */
const OG_LOCALE: Record<Language, string> = {
  en: 'en_GB',
  it: 'it_IT',
}

/**
 * Per-page meta tags: title, description, canonical, the page in the other
 * language (hreflang, English as x-default) and OpenGraph.
 */
export const Seo = ({
  title,
  description,
  type = 'website',
  image,
  noindex = false,
}: SeoProps) => {
  const { pathname } = useLocation()
  const { language } = useLanguage()

  const fullTitle = title ? `${title} — ${profile.name}` : HOME_TITLE
  const canonical = `${SITE_URL}${pathname}`
  const { path } = splitLocale(pathname)
  const urlIn = (lang: Language) => `${SITE_URL}${localePath(path, lang)}`
  const alternateLanguage: Language = language === 'it' ? 'en' : 'it'
  // Images shipped with the site come as paths; OpenGraph needs a full URL.
  const shareImage = image?.startsWith('/')
    ? `${SITE_URL}${image}`
    : (image ?? DEFAULT_IMAGE)

  return (
    <Helmet>
      <html lang={language} />
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      {noindex && <meta name="robots" content="noindex" />}
      {!noindex && <link rel="alternate" hrefLang="en" href={urlIn('en')} />}
      {!noindex && <link rel="alternate" hrefLang="it" href={urlIn('it')} />}
      {!noindex && (
        <link rel="alternate" hrefLang="x-default" href={urlIn('en')} />
      )}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonical} />
      <meta property="og:locale" content={OG_LOCALE[language]} />
      <meta
        property="og:locale:alternate"
        content={OG_LOCALE[alternateLanguage]}
      />
      <meta property="og:image" content={shareImage} />
      {!image && <meta property="og:image:width" content="1200" />}
      {!image && <meta property="og:image:height" content="630" />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={shareImage} />
    </Helmet>
  )
}
