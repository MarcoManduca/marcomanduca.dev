/** Building blocks shared by the pre-rendered page texts. */
import { createElement as h } from 'react'

import ReactMarkdown from 'react-markdown'

import profile from '../../../src/data/profile.json' with { type: 'json' }
import { localePath } from '../routes.mjs'

/**
 * @typedef {{
 *   language: 'en' | 'it',
 *   copy: Record<string, any>,
 *   projects: any[],
 *   articles: any[],
 *   today?: Date,
 * }} PageContext `copy` is the locale file; projects and articles are full
 *   items: projects in the Home deck's order, articles newest first.
 */

export const list = (items) =>
  h('ul', null, ...items.map((item, key) => h('li', { key }, item)))

/** A bilingual API field in the page's language, English when missing. */
export const localize = ({ language }, text) =>
  text?.[language] || text?.en || ''

/** Link to a page of the site, in the page's language. */
export const link = ({ language }, path, label) =>
  h('a', { href: localePath(path, language) }, label)

/** Images are the app's job: here their description is enough. */
const MARKDOWN_COMPONENTS = { img: ({ alt }) => alt }

/** Markdown without raw HTML, as in components/markdown/MarkdownContent. */
export const markdown = (text) =>
  h(ReactMarkdown, { skipHtml: true, components: MARKDOWN_COMPONENTS }, text)

export const profileLinks = () =>
  list([
    h('a', { href: profile.links.github }, 'GitHub'),
    h('a', { href: profile.links.linkedin }, 'LinkedIn'),
  ])

/** The site menu; Learning joins it with the first published article. */
export const navigation = (context) => {
  const { nav, footer } = context.copy
  return h(
    'nav',
    { 'aria-label': nav.mainLabel },
    list([
      link(context, '/', nav.home),
      link(context, '/about-me', nav.aboutMe),
      link(context, '/projects', nav.projects),
      ...(context.articles.length
        ? [link(context, '/learning', nav.learning)]
        : []),
      link(context, '/contacts', nav.contacts),
      link(context, '/privacy-policy', footer.privacy),
    ]),
  )
}
