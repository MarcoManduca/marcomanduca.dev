import { describe, expect, it } from 'vitest'

import en from '../../src/i18n/locales/en.json' with { type: 'json' }
import it_ from '../../src/i18n/locales/it.json' with { type: 'json' }

import { injectContent, renderContent } from './content.mjs'
import { STATIC_ROUTES } from './routes.mjs'

const project = {
  slug: 'deep-layers',
  title: { it: 'Strati', en: 'Deep Layers' },
  description: { it: 'Descrizione', en: 'Predicts <infrared> images.' },
  brief: {
    objective: { it: 'Prevedere', en: 'Predict the infrared' },
    boss: { it: 'Tre maschere', en: 'Three masks' },
    rewards: { it: 'Mappe', en: 'Maps' },
  },
  metrics: [{ value: '0.72', label: { it: 'AUC', en: 'AUC' } }],
  content_markdown: {
    it: '## Il problema\n\nTesto **forte**.',
    en: '## The problem\n\nSome **strong** text.\n\n![A tree of models](/images/tree.svg)\n\n<script>alert(1)</script>',
  },
  technologies: ['Keras', 'Python'],
  links: [{ kind: 'repo', url: 'https://github.com/example/deep-layers' }],
}
const article = {
  slug: 'big-o',
  title: { it: 'Notazione O', en: 'Big-O' },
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

describe('renderContent', () => {
  it.each(STATIC_ROUTES.map(({ path }) => path))(
    'gives %s one main heading and the site menu in both languages',
    (path) => {
      for (const language of ['en', 'it']) {
        const html = renderContent(path, context(language))

        expect(html.match(/<h1>/g)).toHaveLength(1)
        expect(html).toContain(
          `<a href="${language === 'it' ? '/it' : ''}/about-me">`,
        )
      }
    },
  )

  it('tells the whole CV on the About page', () => {
    const html = renderContent('/about-me', context())

    expect(html).toContain('with 7 years of experience')
    expect(html).toContain('<h4>AI solutions</h4><ul><li>Sales assistant')
    expect(html).toContain('Business Data Analyst · AdKaora')
    expect(html).toContain('Master in AI &amp; Data Analytics for Business')
    expect(html).toContain('Databases: PostgreSQL, Oracle, DynamoDB')
  })

  it('lists the projects on the home page, linked in its language', () => {
    const html = renderContent('/', context('it'))

    expect(html).toContain('<a href="/it/projects/deep-layers">Strati</a>')
  })

  it('tells a project with its brief, figures, long read and links', () => {
    const html = renderContent('/projects/deep-layers', context())

    expect(html).toContain('<h1>Deep Layers</h1>')
    expect(html).toContain('Objective: Predict the infrared')
    expect(html).toContain('<li>0.72 AUC</li>')
    expect(html).toContain('<h2>The problem</h2>')
    expect(html).toContain('<strong>strong</strong>')
    expect(html).toContain('href="https://github.com/example/deep-layers"')
  })

  it('writes the figures the Italian way on the Italian page', () => {
    const html = renderContent('/projects/deep-layers', context('it'))

    expect(html).toContain('<li>0,72 AUC</li>')
  })

  it('escapes API content, drops raw HTML and describes images in words', () => {
    const html = renderContent('/projects/deep-layers', context())

    expect(html).toContain('Predicts &lt;infrared&gt; images.')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('<img')
    expect(html).toContain('A tree of models')
  })

  it('opens Learning in the menu with the first article', () => {
    const closed = renderContent('/', context())
    const open = context('en', { articles: [article] })

    expect(closed).not.toContain('href="/learning"')
    expect(renderContent('/', open)).toContain('href="/learning"')
    expect(renderContent('/learning', open)).toContain(
      '<a href="/learning/big-o">Big-O</a>',
    )
    expect(renderContent('/learning/big-o', open)).toContain('Growth rates.')
  })

  it('leaves a page empty when its content could not be read', () => {
    expect(renderContent('/projects/unknown', context())).toBe('')
  })

  it('points a lost visitor back home', () => {
    const html = renderContent('/404', context())

    expect(html).toContain('The page you are looking for does not exist.')
    expect(html).toContain('<a href="/">Back to home</a>')
  })
})

describe('injectContent', () => {
  it('fills the root element, inserting replacement patterns literally', () => {
    const html = injectContent(
      '<body><div id="root"></div></body>',
      '<p>$& $1</p>',
    )

    expect(html).toBe('<body><div id="root"><p>$& $1</p></div></body>')
  })

  it('rejects a shell without the empty root', () => {
    expect(() => injectContent('<body></body>', '')).toThrow(/id="root"/)
  })
})
