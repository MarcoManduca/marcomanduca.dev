/** Text of the Projects page and of each project. */
import { createElement as h } from 'react'

import { localizeNumber } from '../../../src/utils/localizeNumber.ts'

import { link, list, localize, markdown } from './elements.mjs'

/** Every project as a linked title with its description. */
export const projectList = (context) =>
  list(
    context.projects.map(({ slug, title, description }) => [
      h(
        'h3',
        { key: 'title' },
        link(context, `/projects/${slug}`, localize(context, title)),
      ),
      h('p', { key: 'text' }, localize(context, description)),
    ]),
  )

export const projects = (context) => [
  h('h1', null, context.copy.projects.title),
  h('p', null, context.copy.projects.subtitle),
  projectList(context),
]

export const projectPage = (context, project) => {
  const { detail, links } = context.copy.projects
  const text = (value) => localize(context, value)
  return [
    h('h1', null, text(project.title)),
    h('p', null, text(project.description)),
    h('h2', null, detail.brief),
    list([
      `${detail.objective}: ${text(project.brief.objective)}`,
      `${detail.boss}: ${text(project.brief.boss)}`,
      `${detail.rewards}: ${text(project.brief.rewards)}`,
    ]),
    h('h2', null, detail.metrics),
    list(
      project.metrics.map(
        ({ value, label }) =>
          `${localizeNumber(value, context.language)} ${text(label)}`,
      ),
    ),
    markdown(text(project.content_markdown)),
    h('h2', null, detail.stack),
    h('p', null, project.technologies.join(', ')),
    h('h2', null, links),
    list(
      project.links.map(({ kind, url }) =>
        h('a', { href: url }, context.copy.projectLinks[kind]),
      ),
    ),
  ]
}
