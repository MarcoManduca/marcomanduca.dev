/**
 * The text of each page, as plain semantic HTML inside the SPA's root.
 *
 * Crawlers and AI assistants that do not run JS only read the served HTML:
 * without this they would find the meta tags and an empty body. Visitors
 * with JS never see it: public/theme-init.js marks the document before the
 * first paint, src/index.css hides the block, and React replaces it.
 *
 * It says what the page says, from the same locale files and API content
 * (templates in ./content); layout, images and game mechanics are left to the
 * app. React escapes every value.
 */
import { createElement as h } from 'react'

import { renderToStaticMarkup } from 'react-dom/server'

import { aboutMe, home } from './content/cvPages.mjs'
import { navigation } from './content/elements.mjs'
import {
  articlePage,
  contacts,
  learning,
  notFound,
  privacyPolicy,
} from './content/otherPages.mjs'
import { projectPage, projects } from './content/projectPages.mjs'

/** The element the app mounts on, as Vite writes it. */
const EMPTY_ROOT = '<div id="root"></div>'

const PAGES = {
  '/': home,
  '/about-me': aboutMe,
  '/projects': projects,
  '/learning': learning,
  '/contacts': contacts,
  '/privacy-policy': privacyPolicy,
  '/404': notFound,
}

/** Detail pages: path prefix, collection and template. */
const DETAILS = [
  ['/projects/', 'projects', projectPage],
  ['/learning/', 'articles', articlePage],
]

/**
 * The elements of a page's text.
 *
 * @param {string} path Language-neutral path, e.g. /projects/foo
 * @param {import('./content/elements.mjs').PageContext} context
 * @returns {import('react').ReactElement[] | null}
 */
export const pageBody = (path, context) => {
  if (PAGES[path]) return PAGES[path](context)
  for (const [prefix, collection, template] of DETAILS) {
    const item = context[collection].find(
      ({ slug }) => path === `${prefix}${slug}`,
    )
    if (item) return template(context, item)
  }
  return null
}

/**
 * Render the text of a page.
 *
 * @param {string} path Language-neutral path, e.g. /projects/foo
 * @param {import('./content/elements.mjs').PageContext} context
 * @returns {string} HTML, empty for a page whose content could not be read
 */
export const renderContent = (path, context) => {
  const body = pageBody(path, context)
  if (!body) return ''
  return renderToStaticMarkup(
    h(
      'div',
      { id: 'prerendered' },
      navigation(context),
      h('main', null, ...body),
    ),
  )
}

/**
 * Put a page's text inside the app's root element.
 *
 * @param {string} shell Built index.html
 * @param {string} content Output of renderContent()
 * @returns {string}
 */
export const injectContent = (shell, content) => {
  const parts = shell.split(EMPTY_ROOT)
  if (parts.length !== 2) {
    throw new Error(`index.html must contain ${EMPTY_ROOT} once`)
  }
  return parts.join(`<div id="root">${content}</div>`)
}
