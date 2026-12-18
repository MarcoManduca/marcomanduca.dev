/**
 * Per-route meta tags spliced into the built index.html.
 *
 * renderSeoTags() mirrors what src/components/seo/Seo.tsx renders at
 * runtime (same title format, canonical, OpenGraph and Twitter tags), and
 * marks every tag with data-rh so react-helmet-async takes them over once
 * the app runs. Keep the two in sync; both read src/data/profile.json.
 *
 * Each page links itself in both languages (hreflang, English as
 * x-default) and states its own OpenGraph locale.
 *
 * The home page also gets a schema.org Person (JSON-LD) for search engines.
 * It carries no data-rh, so react-helmet-async leaves it alone.
 */

import profile from '../../src/data/profile.json' with { type: 'json' }

export const SITE_NAME = profile.siteName
const HOME_TITLE = `${profile.name} — ${profile.role}`
export const SEO_START = '<!-- seo:start -->'
export const SEO_END = '<!-- seo:end -->'

const HTML_ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/** Escape a value for HTML text and double-quoted attributes. */
export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => HTML_ENTITIES[char])

/** OpenGraph locales, as in src/components/seo/Seo.tsx. */
const OG_LOCALE = { en: 'en_GB', it: 'it_IT' }

const meta = (attribute, name, content) =>
  `<meta data-rh="true" ${attribute}="${name}" content="${escapeHtml(content)}" />`

/**
 * The schema.org Person describing the site owner.
 *
 * @param {string} siteUrl Public origin
 * @returns {Record<string, unknown>}
 */
export const personJsonLd = (siteUrl) => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: profile.name,
  jobTitle: profile.role,
  url: `${siteUrl}/`,
  image: `${siteUrl}/og-image.png`,
  sameAs: [profile.links.github, profile.links.linkedin],
  alumniOf: { '@type': 'CollegeOrUniversity', name: profile.alumniOf },
})

/**
 * Serialise JSON-LD for an inline <script>: `<` is escaped so no value can
 * close the element early.
 *
 * @param {unknown} data
 * @returns {string}
 */
export const jsonLdScript = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`

const alternate = (hreflang, href) =>
  `<link data-rh="true" rel="alternate" hreflang="${hreflang}" href="${escapeHtml(href)}" />`

/**
 * Render the head tags of one route.
 *
 * @param {{ title?: string, description: string, type: string, image?: string, noindex?: boolean }} route
 *   Route meta (see routes.mjs). `noindex` (the 404 page) also drops the
 *   canonical URL: the page is served for any unknown path.
 * @param {string} siteUrl Public origin
 * @param {string} path Route path, e.g. /it/projects/foo
 * @param {{ language?: 'en' | 'it', alternates?: { en: string, it: string } }} [locale]
 *   The page's language and its paths in both languages (hreflang).
 * @returns {string}
 */
export const renderSeoTags = (
  { title, description, type, image, noindex = false },
  siteUrl,
  path,
  { language = 'en', alternates } = {},
) => {
  const fullTitle = title ? `${title} — ${profile.name}` : HOME_TITLE
  const canonical = `${siteUrl}${path}`
  const home = (alternates?.en ?? path) === '/'
  // Images shipped with the site come as paths; OpenGraph needs a full URL.
  const shareImage = image?.startsWith('/')
    ? `${siteUrl}${image}`
    : (image ?? `${siteUrl}/og-image.png`)

  return [
    `<title>${escapeHtml(fullTitle)}</title>`,
    meta('name', 'description', description),
    noindex
      ? meta('name', 'robots', 'noindex')
      : `<link data-rh="true" rel="canonical" href="${escapeHtml(canonical)}" />`,
    ...(alternates
      ? [
          alternate('en', `${siteUrl}${alternates.en}`),
          alternate('it', `${siteUrl}${alternates.it}`),
          alternate('x-default', `${siteUrl}${alternates.en}`),
        ]
      : []),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:title', fullTitle),
    meta('property', 'og:description', description),
    meta('property', 'og:type', type),
    ...(noindex ? [] : [meta('property', 'og:url', canonical)]),
    meta('property', 'og:locale', OG_LOCALE[language]),
    meta(
      'property',
      'og:locale:alternate',
      OG_LOCALE[language === 'it' ? 'en' : 'it'],
    ),
    meta('property', 'og:image', shareImage),
    ...(image
      ? []
      : [
          meta('property', 'og:image:width', '1200'),
          meta('property', 'og:image:height', '630'),
        ]),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', fullTitle),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', shareImage),
    ...(home ? [jsonLdScript(personJsonLd(siteUrl))] : []),
  ].join('\n    ')
}

/**
 * Replace the generic meta block of the SPA shell with a route's tags.
 *
 * Spliced with slice(), not String.replace(): a title containing "$&" would
 * otherwise be rewritten as a replacement pattern.
 *
 * @param {string} shell Built index.html
 * @param {string} tags Output of renderSeoTags()
 * @returns {string}
 */
export const injectSeo = (shell, tags) => {
  const start = shell.indexOf(SEO_START)
  const end = shell.indexOf(SEO_END)
  const single =
    start !== -1 &&
    end > start &&
    shell.indexOf(SEO_START, start + 1) === -1 &&
    shell.indexOf(SEO_END, end + 1) === -1
  if (!single) {
    throw new Error(`index.html must contain ${SEO_START} … ${SEO_END} once`)
  }
  return `${shell.slice(0, start)}${tags}${shell.slice(end + SEO_END.length)}`
}

/**
 * Set the page language on the shell's <html> element (the build writes
 * lang="en"), so crawlers read the Italian pages as Italian.
 *
 * @param {string} shell Built index.html
 * @param {'en' | 'it'} language
 * @returns {string}
 */
export const setHtmlLang = (shell, language) => {
  if (!/<html lang="[a-z-]+"/.test(shell)) {
    throw new Error('index.html must open with <html lang="...">')
  }
  return shell.replace(/<html lang="[a-z-]+"/, `<html lang="${language}"`)
}
