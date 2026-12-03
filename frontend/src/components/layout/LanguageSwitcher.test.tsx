import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { useLocation } from 'react-router'

import { renderWithProviders } from '@/test/utils'

import { LanguageSwitcher } from './LanguageSwitcher'

/** Prints the current URL, to follow the switch's navigation. */
const CurrentUrl = () => {
  const { pathname, search, hash } = useLocation()
  return <output>{`${pathname}${search}${hash}`}</output>
}

describe('LanguageSwitcher', () => {
  it('moves to the same page in Italian, keeping query and hash', async () => {
    renderWithProviders(
      <>
        <LanguageSwitcher />
        <CurrentUrl />
      </>,
      { route: '/projects/x?tab=lab#results' },
    )

    await userEvent.click(screen.getByRole('button', { name: 'Italiano' }))

    expect(screen.getByRole('status')).toHaveTextContent(
      '/it/projects/x?tab=lab#results',
    )
  })

  it('moves an Italian page back to its English URL', async () => {
    const { i18n } = renderWithProviders(
      <>
        <LanguageSwitcher />
        <CurrentUrl />
      </>,
      { route: '/it' },
    )
    await i18n.changeLanguage('it')

    await userEvent.click(screen.getByRole('button', { name: 'English' }))

    expect(screen.getByRole('status').textContent).toBe('/')
  })

  it('marks the current language as pressed', () => {
    renderWithProviders(<LanguageSwitcher />)

    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Italiano' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('switches the UI language to Italian', async () => {
    const { i18n, store } = renderWithProviders(<LanguageSwitcher />)

    await userEvent.click(screen.getByRole('button', { name: 'Italiano' }))

    expect(i18n.language).toBe('it')
    expect(store.getState().game.unlocked).toContain('polyglot')
    expect(screen.getByRole('button', { name: 'Italiano' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('ignores a click on the current language', async () => {
    const { store } = renderWithProviders(<LanguageSwitcher />)

    await userEvent.click(screen.getByRole('button', { name: 'English' }))

    expect(store.getState().game.unlocked).toEqual([])
  })

  it('names each language in that language', () => {
    renderWithProviders(<LanguageSwitcher />)

    expect(screen.getByRole('button', { name: 'Italiano' })).toHaveAttribute(
      'lang',
      'it',
    )
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute(
      'lang',
      'en',
    )
  })
})
