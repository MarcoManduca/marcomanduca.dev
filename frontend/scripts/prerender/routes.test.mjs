import { describe, expect, it, vi } from 'vitest'

import en from '../../src/i18n/locales/en.json' with { type: 'json' }
import it_ from '../../src/i18n/locales/it.json' with { type: 'json' }

import {
  buildRoutes,
  localePath,
  routeFile,
  STATIC_ROUTES,
  translate,
} from './routes.mjs'

const messages = { en, it: it_ }

const project = {
  slug: 'deep-layers',
  title: { it: 'Strati', en: 'Deep Layers' },
  description: { it: 'Descrizione', en: 'Description' },
  cover: { src: '/images/projects/deep-layers/cover.webp' },
  updated_at: '2026-09-01T10:00:00+00:00',
}
const article = {
  slug: 'intro',
  title: { it: 'Introduzione', en: 'Intro' },
  excerpt: { it: 'Estratto', en: 'Excerpt' },
  updated_at: '2026-08-15T08:00:00+00:00',
}

const paths = (routes) => routes.map(({ path }) => path)

describe('buildRoutes', () => {
  it('lists the static routes in English, then in Italian', () => {
    const routes = buildRoutes({ projects: [], articles: [], messages })

    expect(paths(routes)).toEqual([
      ...STATIC_ROUTES.map(({ path }) => path),
      ...STATIC_ROUTES.map(({ path }) => localePath(path, 'it')),
    ])
  })

  it('opens /learning in both languages with the first published article', () => {
    const routes = buildRoutes({ projects: [], articles: [article], messages })

    expect(paths(routes)).toEqual(
      expect.arrayContaining(['/learning', '/it/learning']),
    )
  })

  it('takes the static meta from the messages of each language', () => {
    const routes = buildRoutes({ projects: [], articles: [], messages })
    const about = (language) =>
      routes.find(
        (route) =>
          route.language === language && route.alternates.en === '/about-me',
      )

    expect(about('en').meta).toEqual({
      title: en.about.title,
      description: en.about.subtitle,
      type: 'website',
    })
    expect(about('it')).toMatchObject({
      path: '/it/about-me',
      meta: { title: it_.about.title, description: it_.about.subtitle },
    })
  })

  it('builds a project page in both languages from its card', () => {
    const routes = buildRoutes({ projects: [project], articles: [], messages })
    const alternates = {
      en: '/projects/deep-layers',
      it: '/it/projects/deep-layers',
    }

    expect(routes.find(({ path }) => path === alternates.en)).toEqual({
      path: alternates.en,
      language: 'en',
      alternates,
      priority: '0.7',
      lastmod: '2026-09-01',
      meta: {
        title: 'Deep Layers',
        description: 'Description',
        type: 'article',
        image: '/images/projects/deep-layers/cover.webp',
      },
    })
    expect(routes.at(-1)).toMatchObject({
      path: alternates.it,
      language: 'it',
      alternates,
      meta: { title: 'Strati', description: 'Descrizione' },
    })
  })

  it('falls back to the English text where the Italian one is missing', () => {
    const routes = buildRoutes({
      projects: [{ ...project, title: { en: 'Deep Layers' } }],
      articles: [],
      messages,
    })

    expect(routes.at(-1).meta.title).toBe('Deep Layers')
  })

  it('builds an article page from its summary excerpt', () => {
    const routes = buildRoutes({ projects: [], articles: [article], messages })

    expect(routes.at(-1)).toMatchObject({
      path: '/it/learning/intro',
      lastmod: '2026-08-15',
      meta: { title: 'Introduzione', description: 'Estratto', type: 'article' },
    })
  })

  it.each(['../etc', 'Upper', 'a/b', '', undefined])(
    'skips an item whose slug is %s',
    (slug) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})

      const routes = buildRoutes({
        projects: [{ ...project, slug }],
        articles: [],
        messages,
      })

      expect(routes).toHaveLength(STATIC_ROUTES.length * 2)
    },
  )
})

describe('localePath', () => {
  it.each([
    ['/', 'en', '/'],
    ['/projects', 'en', '/projects'],
    ['/', 'it', '/it'],
    ['/projects', 'it', '/it/projects'],
  ])('maps %s in %s to %s', (path, language, expected) => {
    expect(localePath(path, language)).toBe(expected)
  })
})

describe('translate', () => {
  it.each(
    STATIC_ROUTES.flatMap(({ title, description }) =>
      [title, description].filter(Boolean),
    ),
  )('resolves the static route key %s in both languages', (key) => {
    expect(translate(en, key)).toEqual(expect.any(String))
    expect(translate(it_, key)).toEqual(expect.any(String))
  })

  it('throws on a missing key', () => {
    expect(() => translate(en, 'nope.missing')).toThrow(
      'Missing i18n key: nope.missing',
    )
  })
})

describe('routeFile', () => {
  it.each([
    ['/', '_routes/index.html'],
    ['/about-me', '_routes/about-me.html'],
    ['/projects/deep-layers', '_routes/projects/deep-layers.html'],
    ['/it', '_routes/it.html'],
    ['/it/projects/deep-layers', '_routes/it/projects/deep-layers.html'],
  ])('maps %s to %s', (path, file) => {
    expect(routeFile(path)).toBe(file)
  })
})
