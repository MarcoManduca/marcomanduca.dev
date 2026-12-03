/** sitemap.xml rendering for the pre-rendered routes. */

const XML_ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

/** Escape a value for use as XML text content. */
export const escapeXml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => XML_ENTITIES[char])

const xhtmlLink = (hreflang, href) =>
  `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXml(href)}" />`

const toUrlEntry = (siteUrl, { path, priority, lastmod, alternates }) =>
  [
    '  <url>',
    `    <loc>${escapeXml(`${siteUrl}${path}`)}</loc>`,
    ...(alternates
      ? [
          xhtmlLink('en', `${siteUrl}${alternates.en}`),
          xhtmlLink('it', `${siteUrl}${alternates.it}`),
          xhtmlLink('x-default', `${siteUrl}${alternates.en}`),
        ]
      : []),
    lastmod && `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n')

/**
 * Render the sitemap of the given routes. A route with `alternates` lists
 * its page in both languages (hreflang), as Google reads them in sitemaps.
 *
 * @param {string} siteUrl Public origin, e.g. https://marcomanduca.dev
 * @param {{ path: string, priority: string, lastmod?: string, alternates?: { en: string, it: string } }[]} routes
 * @returns {string}
 */
export const renderSitemap = (
  siteUrl,
  routes,
) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${routes.map((route) => toUrlEntry(siteUrl, route)).join('\n')}
</urlset>
`
