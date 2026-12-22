import { describe, expect, it } from 'vitest'

import en from '../../src/i18n/locales/en.json' with { type: 'json' }
import it_ from '../../src/i18n/locales/it.json' with { type: 'json' }

import { markdownPath, renderLlmsTxt, renderMarkdown } from './markdown.mjs'
import { STATIC_ROUTES } from './routes.mjs'

const SITE = 'https://site.test'

const project = {
  slug: 'deep-layers',
  title: { it: 'Strati', en: 'Deep Layers' },
  description: { it: 'Descrizione', en: 'Predicts infrared images.' },
  brief: {
    objective: { it: 'Prevedere', en: 'Predict the infrared' },
    boss: { it: 'Tre maschere', en: 'Three masks' },
    rewards: { it: 'Mappe', en: 'Maps' },
  },
  metrics: [{ value: '0.72', label: { it: 'AUC', en: 'AUC' } }],
  content_markdown: { it: '## Problema', en: '## Problem\n\n**Strong** text.' },
  technologies: ['Keras', 'Python'],
  links: [{ kind: 'repo', url: 'https://github.com/example/deep-layers' }],
}
const article = {
  slug: 'big-o',
  title: { it: 'Notazione O', en: 'Big-O' },
  excerpt: { it: 'Crescita.', en: 'Growth rates.' },
  content_markdown: { it: 'Crescita.', en: 'Growth rates.' },
}

const context = (language = 'en', overrides = {}) => ({
  language,
  copy: language === 'it' ? it_ : en,
  projects: [project],
  articles: [],
  today: new Date(2026, 11, 18),
  ...overrides,
})

describe('markdownPath', () => {
  it.each([
    ['/', '/index.md'],
    ['/it', '/it.md'],
    ['/projects/foo', '/projects/foo.md'],
  ])('maps %s to %s', (path, expected) => {
    expect(markdownPath(path)).toBe(expected)
  })
})

describe('renderMarkdown', () => {
  it.each(STATIC_ROUTES.map(({ path }) => path))(
    'opens %s with its only main heading and leaves no markup',
    (path) => {
      const text = renderMarkdown(path, context(), SITE)

      expect(text).toMatch(/^# \S/)
      expect(text.match(/^# /gm)).toHaveLength(1)
      expect(text).not.toMatch(/\[object|undefined|<\/?\w+>/)
    },
  )

  it('keeps the Markdown of a project as it was written', () => {
    const text = renderMarkdown('/projects/deep-layers', context(), SITE)

    expect(text).toContain('# Deep Layers\n\nPredicts infrared images.')
    expect(text).toContain('\n\n## Problem\n\n**Strong** text.\n\n')
    expect(text).toContain(
      '- [Source code](https://github.com/example/deep-layers)',
    )
  })

  it('links the pages by full address, in the language of the page', () => {
    const text = renderMarkdown('/projects', context('it'), SITE)

    expect(text).toContain(
      `- [Strati](${SITE}/it/projects/deep-layers): Descrizione`,
    )
  })

  it('is empty for a page whose content could not be read', () => {
    expect(renderMarkdown('/projects/gone', context(), SITE)).toBe('')
  })
})

describe('renderLlmsTxt', () => {
  it('indexes the Markdown pages and the MCP server', () => {
    const text = renderLlmsTxt(context(), SITE)

    expect(text).toMatch(/^# Marco Manduca\n\n> /)
    expect(text).toContain(`(${SITE}/about-me.md)`)
    expect(text).toContain(
      `- [Deep Layers](${SITE}/projects/deep-layers.md): Predicts`,
    )
    expect(text).toContain(`(${SITE}/api/v1/mcp)`)
  })

  it('lists Learning once it has an article', () => {
    const entry = `- [Big-O](${SITE}/learning/big-o.md): Growth rates.`

    expect(renderLlmsTxt(context(), SITE)).not.toContain('/learning/')
    expect(
      renderLlmsTxt(context('en', { articles: [article] }), SITE),
    ).toContain(entry)
  })
})
