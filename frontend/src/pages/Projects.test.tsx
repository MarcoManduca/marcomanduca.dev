import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'

import { projectSummariesFixture } from '@/test/mocks/fixtures'
import { API_URL } from '@/test/mocks/handlers'
import { server } from '@/test/mocks/server'
import { renderWithProviders } from '@/test/utils'
import { FEATURED_SLUG } from '@/utils/deckOrder'

import { Projects } from './Projects'

/** Extra published projects, so the page offers search and filters. */
const PADDING = Array.from({ length: 4 }, (_, index) => ({
  ...projectSummariesFixture[1],
  slug: `extra-${index}`,
  title: { en: `Extra ${index}`, it: `Extra ${index}` },
}))

/** The card around a project's title. */
const cardOf = (title: HTMLElement) =>
  title.closest('h2')!.parentElement!.parentElement!

const titles = () =>
  screen
    .getAllByRole('heading', { level: 2 })
    .map(({ textContent }) => textContent)

describe('Projects', () => {
  it('lists published projects', async () => {
    renderWithProviders(<Projects />)

    expect(
      await screen.findByRole('link', { name: 'Data pipeline' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Portfolio site' }),
    ).toBeInTheDocument()
  })

  it('lists the projects in the order of the Home deck', async () => {
    const [older, newer] = projectSummariesFixture
    server.use(
      http.get(`${API_URL}/projects`, () =>
        HttpResponse.json([
          newer,
          { ...newer, slug: FEATURED_SLUG, title: { en: 'Featured', it: '' } },
          older,
        ]),
      ),
    )
    renderWithProviders(<Projects />)
    await screen.findByRole('link', { name: 'Featured' })

    expect(titles()).toEqual(['Featured', 'Data pipeline', 'Portfolio site'])
  })

  it('gives the first card a full row when the count is odd', async () => {
    const [first, second] = projectSummariesFixture
    server.use(
      http.get(`${API_URL}/projects`, () =>
        HttpResponse.json([first, second, { ...second, slug: 'third' }]),
      ),
    )
    renderWithProviders(<Projects />)
    const link = await screen.findByRole('link', { name: 'Data pipeline' })

    expect(cardOf(link)).toHaveClass('sm:col-span-2')
    expect(
      cardOf(screen.getAllByRole('link', { name: 'Portfolio site' })[0]),
    ).not.toHaveClass('sm:col-span-2')
  })

  it('flags the drafts an admin is served, and only those', async () => {
    const [draft, published] = projectSummariesFixture
    server.use(
      http.get(`${API_URL}/projects`, () =>
        HttpResponse.json([{ ...draft, status: 'draft' }, published]),
      ),
    )
    renderWithProviders(<Projects />)
    await screen.findByRole('link', { name: 'Data pipeline' })

    expect(screen.getAllByText('Draft')).toHaveLength(1)
    expect(screen.queryByText('Published')).not.toBeInTheDocument()
  })

  it('shows every area of a project on its card', async () => {
    renderWithProviders(<Projects />)
    const title = await screen.findByRole('link', { name: 'Data pipeline' })

    const areas = within(cardOf(title)).getByRole('list')
    expect(within(areas).getByText('Data & Analytics')).toBeInTheDocument()
    expect(within(areas).getByText('Cloud & DevOps')).toBeInTheDocument()
  })

  it('hides search and filters while there are only a few projects', async () => {
    renderWithProviders(<Projects />)
    await screen.findByRole('link', { name: 'Data pipeline' })

    expect(screen.queryByLabelText('Search projects')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('shows the cover on the card, or the area art without one', async () => {
    renderWithProviders(<Projects />)

    const withCover = cardOf(
      await screen.findByRole('link', { name: 'Data pipeline' }),
    )
    const withoutCover = cardOf(
      screen.getByRole('link', { name: 'Portfolio site' }),
    )
    expect(
      within(withCover).getByRole('img', { name: 'Pipeline diagram' }),
    ).toHaveAttribute('loading', 'lazy')
    expect(within(withoutCover).queryByRole('img')).not.toBeInTheDocument()
  })

  it('stretches the title link over the whole card', async () => {
    renderWithProviders(<Projects />)
    const link = await screen.findByRole('link', { name: 'Data pipeline' })

    expect(link).toHaveClass('after:absolute', 'after:inset-0')
    expect(cardOf(link)).toHaveClass('relative')
  })

  it('offers a retry when the projects fail to load', async () => {
    server.use(
      http.get(
        `${API_URL}/projects`,
        () => HttpResponse.json({ detail: 'down' }, { status: 500 }),
        { once: true },
      ),
    )
    renderWithProviders(<Projects />)

    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))

    expect(
      await screen.findByRole('link', { name: 'Data pipeline' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  describe('with enough projects to filter', () => {
    beforeEach(() => {
      server.use(
        http.get(`${API_URL}/projects`, () =>
          HttpResponse.json([...projectSummariesFixture, ...PADDING]),
        ),
      )
    })

    it('offers no filter by kind', async () => {
      renderWithProviders(<Projects />)
      await screen.findByRole('link', { name: 'Data pipeline' })

      expect(screen.queryByLabelText('Kind')).not.toBeInTheDocument()
      expect(screen.getAllByRole('combobox')).toHaveLength(3)
    })

    it('filters projects by text search', async () => {
      renderWithProviders(<Projects />)
      await screen.findByRole('link', { name: 'Data pipeline' })

      await userEvent.type(
        screen.getByLabelText('Search projects'),
        'serverless',
      )

      expect(
        screen.getByRole('link', { name: 'Data pipeline' }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: 'Portfolio site' }),
      ).not.toBeInTheDocument()
    })

    it('filters projects by area', async () => {
      renderWithProviders(<Projects />)
      await screen.findByRole('link', { name: 'Data pipeline' })

      await userEvent.selectOptions(screen.getByLabelText('Area'), 'frontend')

      expect(
        screen.getByRole('link', { name: 'Portfolio site' }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: 'Data pipeline' }),
      ).not.toBeInTheDocument()
    })

    it('filters projects by context', async () => {
      renderWithProviders(<Projects />)
      await screen.findByRole('link', { name: 'Data pipeline' })

      await userEvent.selectOptions(screen.getByLabelText('Context'), 'work')

      expect(
        screen.getByRole('link', { name: 'Data pipeline' }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: 'Portfolio site' }),
      ).not.toBeInTheDocument()
    })

    it('filters projects by technology', async () => {
      renderWithProviders(<Projects />)
      await screen.findByRole('link', { name: 'Data pipeline' })

      // Technologies load once the page knows it will show the filters.
      await screen.findByRole('option', { name: 'React' })
      await userEvent.selectOptions(
        screen.getByLabelText('Technology'),
        'React',
      )

      expect(
        screen.queryByRole('link', { name: 'Data pipeline' }),
      ).not.toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'Portfolio site' }),
      ).toBeInTheDocument()
    })

    it('shows an empty state when no project matches', async () => {
      renderWithProviders(<Projects />)
      await screen.findByRole('link', { name: 'Data pipeline' })

      await userEvent.type(screen.getByLabelText('Search projects'), 'zzz-none')

      expect(
        screen.getByText('No projects match the current filters.'),
      ).toBeInTheDocument()
    })
  })

  it('titles each card one level below the page heading', async () => {
    renderWithProviders(<Projects />)

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Data pipeline' }),
    ).toBeInTheDocument()
  })
})

describe('Projects title', () => {
  it('names the page in the document title', async () => {
    renderWithProviders(<Projects />)

    await waitFor(() => expect(document.title).toBe('Projects — Marco Manduca'))
  })
})
