import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { renderWithProviders } from '@/test/utils'
import { applyTheme } from '@/utils/theme'

import { CharacterCard } from './CharacterCard'

const faceOf = (element: HTMLElement) =>
  element.closest('[aria-hidden]') as HTMLElement

const cardControl = () =>
  screen.getByRole('button', { name: 'Flip the character card' })

const swipe = (element: HTMLElement, dx: number, dy = 0) => {
  fireEvent.touchStart(element, { touches: [{ clientX: 200, clientY: 300 }] })
  fireEvent.touchEnd(element, {
    changedTouches: [{ clientX: 200 + dx, clientY: 300 + dy }],
  })
}

describe('CharacterCard', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the front: role, name, level and portrait', () => {
    renderWithProviders(<CharacterCard />)

    const name = screen.getByRole('heading', {
      level: 1,
      name: 'Marco Manduca',
    })
    expect(faceOf(name)).toHaveAttribute('aria-hidden', 'false')
    expect(screen.getByText('AI & Data Professional')).toBeInTheDocument()
    expect(screen.getByText(/^Level: \d+ years of experience$/)).toBeVisible()
    expect(
      screen.getByRole('img', {
        name: 'Illustration of Marco Manduca as an explorer reading a map',
      }),
    ).toBeInTheDocument()
  })

  it('levels up with the years since the first job started', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    // First job in the CV copy: September 2019, so level 8 from September 2027.
    vi.setSystemTime(new Date(2026, 11, 31))
    const { unmount } = renderWithProviders(<CharacterCard />)
    expect(screen.getByText('LV 7')).toBeInTheDocument()
    expect(screen.getByText('Level: 7 years of experience')).toBeInTheDocument()
    unmount()

    vi.setSystemTime(new Date(2027, 8, 1))
    renderWithProviders(<CharacterCard />)
    expect(screen.getByText('LV 8')).toBeInTheDocument()
  })

  it('flips to the back when the card is clicked', async () => {
    renderWithProviders(<CharacterCard />)
    const description = screen.getByText(/I design the path from raw data/)
    expect(faceOf(description)).toHaveAttribute('aria-hidden', 'true')

    await userEvent.click(cardControl())

    expect(faceOf(description)).toHaveAttribute('aria-hidden', 'false')
    const name = screen.getByRole('heading', {
      level: 1,
      name: 'Marco Manduca',
      hidden: true,
    })
    expect(faceOf(name)).toHaveAttribute('aria-hidden', 'true')
    expect(cardControl()).toHaveAttribute('aria-pressed', 'true')
  })

  it('flips on a horizontal swipe but not on a vertical scroll', () => {
    renderWithProviders(<CharacterCard />)

    swipe(cardControl(), 0, 120)
    expect(cardControl()).toHaveAttribute('aria-pressed', 'false')

    swipe(cardControl(), -80)
    expect(cardControl()).toHaveAttribute('aria-pressed', 'true')
  })

  it('ignores a short touch drag', () => {
    renderWithProviders(<CharacterCard />)

    swipe(cardControl(), 20)

    expect(cardControl()).toHaveAttribute('aria-pressed', 'false')
  })

  it('unlocks the curious achievement on the first flip', async () => {
    const { store } = renderWithProviders(<CharacterCard />)

    await userEvent.click(cardControl())

    expect(store.getState().game.unlocked).toContain('curious')
  })

  it('shows the art of the active theme and swaps it on a theme switch', () => {
    document.documentElement.dataset.theme = 'dark'
    renderWithProviders(<CharacterCard />)
    const art = screen.getByRole('img', { name: /Illustration of Marco/ })

    expect(art).toHaveAttribute('src', expect.stringContaining('dark'))
    expect(art.getAttribute('srcset')).not.toMatch(/light/)

    act(() => applyTheme('light'))

    expect(art).toHaveAttribute('src', expect.stringContaining('light'))
    expect(art.getAttribute('srcset')).not.toMatch(/dark/)
  })

  it('lists the skills, AI included, and the description on the back', () => {
    renderWithProviders(<CharacterCard />)

    expect(screen.getByText('Python · SQL')).toBeInTheDocument()
    expect(screen.getByText('AWS')).toBeInTheDocument()
    expect(screen.getByText('Power BI')).toBeInTheDocument()
    expect(screen.getByText('AI')).toBeInTheDocument()
    expect(screen.getByText('Claude Code')).toBeInTheDocument()
    expect(
      screen.getByText(/I design the path from raw data/),
    ).toBeInTheDocument()
  })

  it('flips back and forth with the keyboard', async () => {
    renderWithProviders(<CharacterCard />)
    cardControl().focus()

    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{Enter}')

    expect(cardControl()).toHaveAttribute('aria-pressed', 'false')
  })
})
