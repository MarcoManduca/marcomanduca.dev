/**
 * Each page as Markdown (/about-me.md, /it/projects/foo.md) and /llms.txt,
 * the index of them that points AI assistants to the text of the site
 * (https://llmstxt.org). The backend's MCP server reads /about-me.md too.
 *
 * The pages come from the same templates as the pre-rendered HTML
 * (./content): this only writes their elements in another syntax.
 */
import profile from '../../src/data/profile.json' with { type: 'json' }

import { pageBody } from './content.mjs'
import { localize } from './content/elements.mjs'
import { localePath } from './routes.mjs'

/** Path of the MCP server (backend/src/routers/mcp.py). */
const MCP_PATH = '/api/v1/mcp'

/**
 * Public path of a page's Markdown version.
 *
 * @param {string} path Route path, e.g. /projects/foo
 * @returns {string} e.g. /projects/foo.md
 */
export const markdownPath = (path) =>
  path === '/' ? '/index.md' : `${path}.md`

const children = ({ props }) => [props.children ?? []].flat(Infinity)

/** The text of a node and its descendants, on one line. */
const inline = (node, siteUrl) => {
  if (node == null || typeof node === 'boolean') return ''
  if (Array.isArray(node)) {
    return node
      .map((child) => inline(child, siteUrl))
      .filter(Boolean)
      .join(': ')
  }
  if (typeof node !== 'object') return String(node)
  const text = children(node)
    .map((child) => inline(child, siteUrl))
    .join('')
  if (node.type !== 'a') return text
  const { href } = node.props
  return `[${text}](${href.startsWith('/') ? `${siteUrl}${href}` : href})`
}

/** One block: a heading, a paragraph, a list, or Markdown from the API. */
const block = (node, siteUrl) => {
  if (!node) return ''
  const { type } = node
  // <ReactMarkdown>: its source is what we are after.
  if (typeof type === 'function') return String(node.props.children).trim()
  if (/^h[1-6]$/.test(type)) {
    return `${'#'.repeat(Number(type[1]))} ${inline(node, siteUrl)}`
  }
  if (type === 'ul') {
    return children(node)
      .map(({ props }) => `- ${inline(props.children, siteUrl)}`)
      .join('\n')
  }
  return inline(node, siteUrl)
}

/**
 * Render a page as Markdown.
 *
 * @param {string} path Language-neutral path, e.g. /projects/foo
 * @param {import('./content/elements.mjs').PageContext} context
 * @param {string} siteUrl Public origin, for links
 * @returns {string} Empty for a page whose content could not be read
 */
export const renderMarkdown = (path, context, siteUrl) => {
  const blocks = (pageBody(path, context) ?? [])
    .map((node) => block(node, siteUrl))
    .filter(Boolean)
  return blocks.length ? `${blocks.join('\n\n')}\n` : ''
}

/**
 * Render /llms.txt, in English with a pointer to the Italian pages.
 *
 * @param {import('./content/elements.mjs').PageContext} context English page context
 * @param {string} siteUrl Public origin
 * @returns {string}
 */
export const renderLlmsTxt = (context, siteUrl) => {
  const { copy, projects, articles } = context
  const entry = (path, title, text) =>
    `- [${title}](${siteUrl}${markdownPath(path)}): ${text}`
  const details = (prefix, items, describe) =>
    items.map((item) =>
      entry(
        `${prefix}/${item.slug}`,
        localize(context, item.title),
        localize(context, describe(item)),
      ),
    )
  const section = (title, entries) =>
    entries.length ? [`## ${title}\n\n${entries.join('\n')}`] : []

  return `${[
    `# ${profile.name}`,
    `> ${profile.role}. ${copy.home.heroTagline}`,
    `Every page has a Markdown version at its address plus \`.md\`, in English and in Italian (under \`${localePath('/', 'it')}\`).`,
    ...section('Profile', [
      entry('/about-me', copy.about.title, copy.about.subtitle),
      entry('/contacts', copy.contacts.title, copy.contacts.subtitle),
    ]),
    ...section(
      copy.projects.title,
      details('/projects', projects, ({ description }) => description),
    ),
    ...section(
      copy.learning.title,
      details('/learning', articles, ({ excerpt }) => excerpt),
    ),
    ...section('Tools', [
      `- [MCP server](${siteUrl}${MCP_PATH}): read-only tools to query the profile and the projects (Streamable HTTP, no authentication)`,
    ]),
  ].join('\n\n')}\n`
}
