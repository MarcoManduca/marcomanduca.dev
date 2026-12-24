import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { renderWithProviders } from '@/test/utils'

import { AboutMe } from './AboutMe'

/** Viewport top (px) of each timeline entry; the others sit far below. */
const placeEntries = (tops: Record<string, number>) =>
  vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      return { top: tops[this.id] ?? 10_000 } as DOMRect
    })

const scrollTo = (y: number) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  fireEvent.scroll(window)
}

const currentEntry = () =>
  screen
    .getAllByRole('listitem')
    .filter((entry) => entry.getAttribute('aria-current') === 'location')

describe('AboutMe', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  })

  it('renders the bio, experience, education and skill sections', () => {
    renderWithProviders(<AboutMe />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'About me' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Experience' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Education' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Skills' }),
    ).toBeInTheDocument()
  })

  it('counts the bio years of experience from the first job', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    // First job in the CV copy: September 2019, so 7 full years until
    // August 2027.
    vi.setSystemTime(new Date(2027, 7, 31))
    renderWithProviders(<AboutMe />)
    vi.useRealTimers()

    expect(
      screen.getByText(/^AI & Data professional with 7 years of experience/),
    ).toBeInTheDocument()
  })

  it('lists experience, education and individual skills', () => {
    renderWithProviders(<AboutMe />)

    expect(screen.getByText('November 2020 — Present')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'MSc in Data Science' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Python').length).toBeGreaterThan(0)
    expect(screen.getByText('Power BI')).toBeInTheDocument()
  })

  it('groups the current job by theme, and leaves a single group untitled', () => {
    renderWithProviders(<AboutMe />)

    const current = within(document.getElementById('work-2020-11')!)
    expect(
      current
        .getAllByRole('heading', { level: 4 })
        .map(({ textContent }) => textContent),
    ).toEqual(['AI solutions', 'Data products and engineering'])
    const [ai, data] = current.getAllByRole('list')
    expect(ai).toHaveTextContent('Sales assistant')
    expect(data).toHaveTextContent('Data pipelines')

    const previous = within(document.getElementById('work-2019-09')!)
    expect(previous.queryByRole('heading', { level: 4 })).toBeNull()
    expect(previous.getByText(/^Compliance:/)).toBeInTheDocument()
  })

  it('describes each course with its facts, areas of study and official page', () => {
    renderWithProviders(<AboutMe />)

    const bachelor = document.getElementById('study-2015-09')!
    expect(
      within(bachelor).getByText('Class').nextElementSibling,
    ).toHaveTextContent('L-41')
    expect(
      within(bachelor).getByText('Credits').nextElementSibling,
    ).toHaveTextContent('180 ECTS')
    expect(
      within(bachelor).getByText(
        'Department of Statistics and Quantitative Methods',
      ),
    ).toBeInTheDocument()
    expect(
      within(bachelor).getByRole('list', { name: 'Areas of study' }),
    ).toHaveTextContent('Mathematics & Probability')
    const page = within(bachelor).getByRole('link', {
      name: 'Official course page ↗',
    })
    expect(page).toHaveAttribute(
      'href',
      'https://www.unimib.it/triennale/statistica-gestione-informazioni',
    )
    expect(page).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('folds the study plan of a degree away under its course count', async () => {
    renderWithProviders(<AboutMe />)

    const bachelor = document.getElementById('study-2015-09')!
    const course = within(bachelor).getByText('Design of Experiments')
    expect(course).not.toBeVisible()

    await userEvent.click(within(bachelor).getByText('Study plan · 20 courses'))

    expect(course).toBeVisible()
    expect(document.getElementById('study-2025-09')).toHaveTextContent(
      'Study plan · 13 courses',
    )
  })

  it('links the certification earned along a degree to its public check', () => {
    renderWithProviders(<AboutMe />)

    const bachelor = document.getElementById('study-2015-09')!
    expect(
      within(bachelor).getByText(
        'SAS Certified Specialist: Base Programming Using SAS 9.4',
      ),
    ).toBeInTheDocument()
    expect(
      within(bachelor).getByText(/Active since November 2019/),
    ).toBeInTheDocument()
    expect(
      within(bachelor).getByRole('link', { name: 'Verify credential ↗' }),
    ).toHaveAttribute(
      'href',
      'https://cp.certmetrics.com/SAS/en/public/verify/credential/QN5RHZB12ERE1L9X',
    )
  })

  it('lists the four courses of the Master, with no certification', () => {
    renderWithProviders(<AboutMe />)

    const master = document.getElementById('study-2024-04')!
    expect(
      within(master).getByText('Study plan · 4 courses'),
    ).toBeInTheDocument()
    expect(
      within(master).getByText('Data Analytics and Management for Business'),
    ).toBeInTheDocument()
    expect(within(master).queryByText('Certification')).not.toBeInTheDocument()
  })

  it('groups the skills like the Home stats, then lists the languages', () => {
    renderWithProviders(<AboutMe />)

    const skills = screen.getByRole('heading', { level: 2, name: 'Skills' })
      .nextElementSibling as HTMLElement
    const groups = within(skills)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)
    expect(groups).toEqual([
      'Programming & Backend',
      'AI & Machine/Deep Learning',
      'Cloud & DevOps',
      'Databases',
      'BI & CRM',
      'Languages',
    ])
    expect(within(skills).getByText('English (B2/C1)')).toBeInTheDocument()
    expect(screen.getByText('Claude Code')).toBeInTheDocument()
  })

  it('gives every timeline entry an anchor for the home quests', () => {
    renderWithProviders(<AboutMe />)

    expect(document.getElementById('work-2020-11')).toHaveTextContent(
      'Business Data Analyst',
    )
    expect(document.getElementById('study-2015-09')).toHaveTextContent(
      'BSc in Statistics',
    )
  })

  it('marks the entry the URL points at as the current location', () => {
    renderWithProviders(<AboutMe />, { route: '/about-me#study-2015-09' })

    expect(currentEntry()).toHaveLength(1)
    expect(currentEntry()[0]).toHaveTextContent('BSc in Statistics')
  })

  it('highlights the entry crossing the reading line as the reader scrolls', () => {
    // jsdom viewport: 768px tall, so the reading line sits at ~269px.
    placeEntries({ 'work-2020-11': 900 })
    renderWithProviders(<AboutMe />)
    expect(currentEntry()).toHaveLength(0)

    placeEntries({ 'work-2020-11': -300, 'work-2019-09': 120 })
    scrollTo(700)
    expect(currentEntry()[0]).toHaveTextContent(
      'Business Intelligence Consultant',
    )

    placeEntries({
      'work-2020-11': -900,
      'work-2019-09': -400,
      'study-2025-09': 250,
    })
    scrollTo(1300)
    expect(currentEntry()[0]).toHaveTextContent('MSc in Data Science')
  })

  it('indexes the sections and CV entries, lighting up the current one', () => {
    renderWithProviders(<AboutMe />, { route: '/about-me#study-2015-09' })

    const index = within(
      screen.getByRole('navigation', { name: 'On this page' }),
    )
    const links = index.getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual([
      'Experience',
      'Business Data Analyst',
      'Business Intelligence Consultant',
      'Education',
      'MSc in Data Science',
      'Master in AI & Data Analytics for Business',
      'BSc in Statistics',
      'Skills',
    ])
    links.forEach((link) =>
      expect(
        document.querySelector(link.getAttribute('href')!),
      ).toBeInTheDocument(),
    )
    expect(index.getByRole('link', { current: 'location' })).toHaveTextContent(
      'BSc in Statistics',
    )
  })

  it('keeps the linked entry highlighted until the reader scrolls away', () => {
    placeEntries({ 'work-2020-11': 100 })
    renderWithProviders(<AboutMe />, { route: '/about-me#study-2015-09' })

    fireEvent.scroll(window)
    expect(currentEntry()[0]).toHaveTextContent('BSc in Statistics')

    scrollTo(40)
    expect(currentEntry()[0]).toHaveTextContent('Business Data Analyst')
  })

  it('shows the real photo next to the bio', () => {
    renderWithProviders(<AboutMe />)

    const photo = screen.getByRole('img', { name: 'Photo of Marco Manduca' })
    expect(photo).toHaveAttribute(
      'srcset',
      expect.stringContaining('about-portrait-680'),
    )
    expect(photo).toHaveAttribute('fetchpriority', 'high')
    expect(photo).not.toHaveAttribute('loading', 'lazy')
  })

  it('renders the CV download button', () => {
    renderWithProviders(<AboutMe />)

    expect(
      screen.getByRole('button', { name: 'Download CV' }),
    ).toBeInTheDocument()
  })
})

describe('AboutMe title', () => {
  it('names the page in the document title', async () => {
    renderWithProviders(<AboutMe />)

    await waitFor(() => expect(document.title).toBe('About me — Marco Manduca'))
  })
})
