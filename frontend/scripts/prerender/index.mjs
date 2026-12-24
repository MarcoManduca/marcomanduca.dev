/**
 * Build-time pre-render for marcomanduca.dev (runs after `vite build`).
 *
 * Link previews (LinkedIn, Slack, X, ...) and crawlers that do not run JS
 * only see the HTML the server sends. So for every public route, in both
 * languages (English at /, Italian under /it), this writes a copy of the
 * built index.html carrying that route's language, meta tags and text to
 * dist/_routes/<path>.html, plus dist/_routes/404.html and
 * dist/sitemap.xml. Each page also gets a Markdown version for AI
 * assistants (dist/<path>.md), indexed by dist/llms.txt. The CloudFront function serves those pages for the
 * paths the deploy lists in its key value store
 * (infra/scripts/deploy-frontend.sh), and the SPA shell otherwise.
 *
 * Usage: node scripts/prerender/index.mjs
 * Env:
 *   SITE_URL          public origin (default https://marcomanduca.dev)
 *   API_URL           API base      (default `${SITE_URL}/api/v1`)
 *   PRERENDER_STRICT  1 = fail when the API can't be read (deploys)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import en from '../../src/i18n/locales/en.json' with { type: 'json' }
import it from '../../src/i18n/locales/it.json' with { type: 'json' }
import { byDeckOrder } from '../../src/utils/deckOrder.ts'

import { fetchCollection, fetchDetails } from './api.mjs'
import { injectContent, renderContent } from './content.mjs'
import { injectSeo, renderSeoTags, setHtmlLang } from './html.mjs'
import { markdownPath, renderLlmsTxt, renderMarkdown } from './markdown.mjs'
import {
  buildRoutes,
  NOT_FOUND_ROUTE,
  routeFile,
  translate,
} from './routes.mjs'
import { renderSitemap } from './sitemap.mjs'

const SITE_URL = process.env.SITE_URL ?? 'https://marcomanduca.dev'
const API_URL = process.env.API_URL ?? `${SITE_URL}/api/v1`
const strict = process.env.PRERENDER_STRICT === '1'
const DIST = resolve(import.meta.dirname, '../../dist')

const [projects, articles] = await Promise.all([
  fetchCollection(API_URL, '/projects', { strict }),
  fetchCollection(API_URL, '/learning', { strict }),
])
projects.sort(byDeckOrder)
const content = {
  projects: await fetchDetails(API_URL, '/projects', projects, { strict }),
  articles: await fetchDetails(API_URL, '/learning', articles, { strict }),
}
const messages = { en, it }
const routes = buildRoutes({ projects, articles, messages })
const shell = readFileSync(resolve(DIST, 'index.html'), 'utf8')

const contextFor = (language) => ({
  ...content,
  language,
  copy: messages[language],
})

const write = (file, text) => {
  const target = resolve(DIST, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, text)
}

/** Write a page: the shell with its language, meta tags and text. */
const writePage = (path, language, tags, contentPath) => {
  const text = renderContent(contentPath, contextFor(language))
  const page = injectSeo(setHtmlLang(shell, language), tags)
  write(routeFile(path), injectContent(page, text))
}

/** Write a page's Markdown version, unless its content is missing. */
const writeMarkdown = ({ path, language, alternates }) => {
  const text = renderMarkdown(alternates.en, contextFor(language), SITE_URL)
  if (text) write(markdownPath(path).slice(1), text)
}

for (const route of routes) {
  const tags = renderSeoTags(route.meta, SITE_URL, route.path, route)
  writePage(route.path, route.language, tags, route.alternates.en)
  writeMarkdown(route)
}
write('llms.txt', renderLlmsTxt(contextFor('en'), SITE_URL))
const notFoundTags = renderSeoTags(
  {
    title: translate(en, NOT_FOUND_ROUTE.title),
    description: translate(en, NOT_FOUND_ROUTE.description),
    type: 'website',
    noindex: true,
  },
  SITE_URL,
  NOT_FOUND_ROUTE.path,
)
writePage(NOT_FOUND_ROUTE.path, 'en', notFoundTags, NOT_FOUND_ROUTE.path)
write('sitemap.xml', renderSitemap(SITE_URL, routes))

console.log(
  `Pre-rendered ${routes.length} routes into dist/_routes and dist/sitemap.xml ` +
    `(${projects.length} projects, ${articles.length} articles).`,
)
