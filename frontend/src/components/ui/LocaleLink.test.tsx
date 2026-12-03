import { screen } from '@testing-library/react'

import { renderWithProviders } from '@/test/utils'

import { LocaleLink } from './LocaleLink'
import { LocaleNavLink } from './LocaleNavLink'

describe('LocaleLink', () => {
  it('keeps English links unprefixed', () => {
    renderWithProviders(<LocaleLink to="/contacts">Contacts</LocaleLink>)

    expect(screen.getByRole('link', { name: 'Contacts' })).toHaveAttribute(
      'href',
      '/contacts',
    )
  })

  it('points to the Italian page while the site is in Italian', async () => {
    const { i18n } = renderWithProviders(
      <>
        <LocaleLink to="/">Home</LocaleLink>
        <LocaleNavLink to="/projects">Progetti</LocaleNavLink>
        <LocaleLink to="https://github.com">GitHub</LocaleLink>
      </>,
    )
    await i18n.changeLanguage('it')

    expect(await screen.findByRole('link', { name: 'Home' })).toHaveAttribute(
      'href',
      '/it',
    )
    expect(screen.getByRole('link', { name: 'Progetti' })).toHaveAttribute(
      'href',
      '/it/projects',
    )
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com',
    )
  })
})
