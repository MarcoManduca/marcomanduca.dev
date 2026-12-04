import { describe, expect, it } from 'vitest'

import { escapeXml, renderSitemap } from './sitemap.mjs'

describe('renderSitemap', () => {
  it('lists every route with its priority and optional lastmod', () => {
    const xml = renderSitemap('https://marcomanduca.dev', [
      { path: '/', priority: '1.0' },
      { path: '/projects/a', priority: '0.7', lastmod: '2026-09-01' },
    ])

    expect(xml).toBe(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://marcomanduca.dev/</loc>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://marcomanduca.dev/projects/a</loc>
    <lastmod>2026-09-01</lastmod>
    <priority>0.7</priority>
  </url>
</urlset>
`)
  })
})

describe('renderSitemap alternates', () => {
  it('lists the page in both languages, English as x-default', () => {
    const xml = renderSitemap('https://marcomanduca.dev', [
      {
        path: '/it/projects',
        priority: '0.9',
        alternates: { en: '/projects', it: '/it/projects' },
      },
    ])

    expect(xml).toContain(`  <url>
    <loc>https://marcomanduca.dev/it/projects</loc>
    <xhtml:link rel="alternate" hreflang="en" href="https://marcomanduca.dev/projects" />
    <xhtml:link rel="alternate" hreflang="it" href="https://marcomanduca.dev/it/projects" />
    <xhtml:link rel="alternate" hreflang="x-default" href="https://marcomanduca.dev/projects" />
    <priority>0.9</priority>
  </url>`)
  })
})

describe('escapeXml', () => {
  it('escapes the five XML entities', () => {
    expect(escapeXml(`<&>"'`)).toBe('&lt;&amp;&gt;&quot;&apos;')
  })
})
