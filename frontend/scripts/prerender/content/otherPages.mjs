/** Text of Learning, Contacts, the privacy policy and the 404 page. */
import { createElement as h } from 'react'

import { link, list, localize, markdown, profileLinks } from './elements.mjs'

export const learning = (context) => [
  h('h1', null, context.copy.learning.title),
  h('p', null, context.copy.learning.subtitle),
  list(
    context.articles.map(({ slug, title }) =>
      link(context, `/learning/${slug}`, localize(context, title)),
    ),
  ),
]

export const articlePage = (context, article) => [
  h('h1', null, localize(context, article.title)),
  markdown(localize(context, article.content_markdown)),
]

export const contacts = ({ copy: { contacts: copy } }) => [
  h('h1', null, copy.title),
  h('p', null, copy.subtitle),
  h('p', null, copy.channels.text),
  profileLinks(),
]

export const privacyPolicy = ({ copy: { privacy } }) => [
  h('h1', null, privacy.title),
  h('p', null, privacy.subtitle),
  h('p', null, privacy.lastUpdated),
  ...privacy.sections.flatMap(({ heading, body, items }) => [
    h('h2', null, heading),
    h('p', null, body),
    items && list(items),
  ]),
]

export const notFound = (context) => {
  const { title, message, backHome } = context.copy.notFound
  return [
    h('h1', null, title),
    h('p', null, message),
    link(context, '/', backHome),
  ]
}
