import { act, screen, within } from '@testing-library/react'

import { leaveFootprint } from '@/store/gameSlice'
import { renderWithProviders } from '@/test/utils'

import { AchievementShelf } from './AchievementShelf'

const tile = (name: RegExp) =>
  screen
    .getAllByRole('listitem')
    .find((item) => name.test(item.textContent ?? ''))

describe('AchievementShelf', () => {
  it('lists every achievement with the unlocked count', () => {
    renderWithProviders(<AchievementShelf />, {
      game: { unlocked: ['firstStep', 'contact'] },
    })

    expect(screen.getByRole('heading', { name: 'Achievements' })).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(7)
    expect(screen.getByText('2/7')).toBeInTheDocument()
    expect(screen.queryByText('Reader')).not.toBeInTheDocument()
    expect(
      within(tile(/First step/)!).getByText('Unlocked'),
    ).toBeInTheDocument()
    expect(within(tile(/Polyglot/)!).getByText('Locked')).toBeInTheDocument()
  })

  it('shows the progress of the achievements earned with a goal', () => {
    renderWithProviders(<AchievementShelf />, {
      game: { visitedProjects: ['a'], footprints: 420 },
    })

    expect(screen.getByText('Explorer 1/3')).toBeInTheDocument()
    expect(screen.getByText('Level Up 420/1,000')).toBeInTheDocument()
    expect(
      screen.getByText('Leave 1,000 footprints with the mouse'),
    ).toBeInTheDocument()
  })

  it('names every achievement and its hint before it is unlocked', () => {
    renderWithProviders(<AchievementShelf />)

    expect(
      within(tile(/Eclipse/)!).getByText('Switch the site theme'),
    ).toBeInTheDocument()
    expect(within(tile(/Eclipse/)!).getByText('Locked')).toBeInTheDocument()
  })

  it('drops the progress once a goal achievement is unlocked', () => {
    renderWithProviders(<AchievementShelf />, {
      game: { unlocked: ['levelUp'], footprints: 1000 },
    })

    expect(within(tile(/Level Up/)!).getByText('Unlocked')).toBeInTheDocument()
    expect(screen.queryByText(/1,000\/1,000/)).not.toBeInTheDocument()
  })

  it('follows the footprints left while it is on screen', () => {
    const { store } = renderWithProviders(<AchievementShelf />, {
      game: { footprints: 420 },
    })

    act(() => {
      store.dispatch(leaveFootprint())
    })

    expect(screen.getByText('Level Up 421/1,000')).toBeInTheDocument()
  })

  it('asks touch screens to walk by scrolling for Level Up', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(hover: none)',
    }))
    renderWithProviders(<AchievementShelf />)

    expect(
      within(tile(/Level Up/)!).getByText(
        'Walk 1,000 steps by scrolling the pages',
      ),
    ).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})
