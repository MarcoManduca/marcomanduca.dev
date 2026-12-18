import { waitFor } from '@testing-library/react'

import { renderWithProviders } from '@/test/utils'

import { Seo } from './Seo'

const metaContent = (selector: string) =>
  document.head.querySelector(selector)?.getAttribute('content')

describe('Seo', () => {
  it('emits title, canonical, locales and the default share image', async () => {
    renderWithProviders(<Seo title="Projects" description="All projects" />, {
      route: '/projects',
    })

    await waitFor(() => expect(document.title).toBe('Projects — Marco Manduca'))
    expect(
      document.head.querySelector('link[rel="canonical"]'),
    ).toHaveAttribute('href', 'https://marcomanduca.dev/projects')
    expect(metaContent('meta[property="og:locale"]')).toBe('en_GB')
    expect(metaContent('meta[property="og:locale:alternate"]')).toBe('it_IT')
    expect(metaContent('meta[property="og:image"]')).toBe(
      'https://marcomanduca.dev/og-image.png',
    )
    expect(metaContent('meta[name="twitter:card"]')).toBe('summary_large_image')
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
  })

  it('titles the home page with the name and role', async () => {
    renderWithProviders(<Seo description="Home" />)

    await waitFor(() =>
      expect(document.title).toBe('Marco Manduca — AI & Data Professional'),
    )
    expect(metaContent('meta[property="og:site_name"]')).toBe(
      'marcomanduca.dev',
    )
  })

  it('uses the page image and noindex when provided', async () => {
    renderWithProviders(
      <Seo
        description="Missing"
        image="https://cdn.example.com/p1.png"
        noindex
      />,
    )

    await waitFor(() =>
      expect(metaContent('meta[name="robots"]')).toBe('noindex'),
    )
    expect(metaContent('meta[property="og:image"]')).toBe(
      'https://cdn.example.com/p1.png',
    )
    expect(
      document.head.querySelector('meta[property="og:image:width"]'),
    ).toBeNull()
  })

  it('makes an image shipped with the site a full URL', async () => {
    renderWithProviders(
      <Seo description="Cover" image="/images/projects/a/cover.webp" />,
    )

    await waitFor(() =>
      expect(metaContent('meta[property="og:image"]')).toBe(
        'https://marcomanduca.dev/images/projects/a/cover.webp',
      ),
    )
  })

  it('links the page in both languages, English as x-default', async () => {
    renderWithProviders(<Seo title="Progetti" description="Tutti" />, {
      route: '/it/projects',
    })

    const alternate = (lang: string) =>
      document.head
        .querySelector(`link[rel="alternate"][hreflang="${lang}"]`)
        ?.getAttribute('href')
    await waitFor(() =>
      expect(alternate('it')).toBe('https://marcomanduca.dev/it/projects'),
    )
    expect(alternate('en')).toBe('https://marcomanduca.dev/projects')
    expect(alternate('x-default')).toBe('https://marcomanduca.dev/projects')
    expect(
      document.head.querySelector('link[rel="canonical"]'),
    ).toHaveAttribute('href', 'https://marcomanduca.dev/it/projects')
  })

  it('links no alternates on a noindex page', async () => {
    renderWithProviders(<Seo description="Missing" noindex />, {
      route: '/it/nope',
    })

    await waitFor(() =>
      expect(metaContent('meta[name="robots"]')).toBe('noindex'),
    )
    expect(document.head.querySelector('link[rel="alternate"]')).toBeNull()
  })
})
