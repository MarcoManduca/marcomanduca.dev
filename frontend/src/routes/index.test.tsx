import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { AuthState } from '@/hooks/useAuth'
import { renderWithProviders } from '@/test/utils'
import { LANGUAGE_STORAGE_KEY } from '@/utils/preferredLanguage'

import { AppRoutes } from './index'

const mockUseAuth = vi.fn<() => AuthState>()

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}))

const adminAuth: AuthState = {
  isLoading: false,
  isAuthenticated: true,
  isAdmin: true,
  error: null,
  userName: 'admin@example.com',
  signIn: vi.fn(),
  signOut: vi.fn(),
}

describe('AppRoutes', () => {
  it('renders the home page on the root route', () => {
    mockUseAuth.mockReturnValue(adminAuth)
    renderWithProviders(<AppRoutes />, { route: '/' })

    expect(
      screen.getByRole('heading', { name: 'Marco Manduca' }),
    ).toBeInTheDocument()
  })

  it('renders the not found page on an unknown route', () => {
    mockUseAuth.mockReturnValue(adminAuth)
    renderWithProviders(<AppRoutes />, { route: '/nope' })

    expect(screen.getByText('404')).toBeInTheDocument()
  })

  it('lazy-loads the public detail pages', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    // `use()` suspends inside act(): it has to be awaited to resume.
    await act(async () => {
      renderWithProviders(<AppRoutes />, { route: '/projects/data-pipeline' })
    })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Data pipeline' }),
    ).toBeInTheDocument()
  })

  it('lazy-loads the privacy policy page', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    renderWithProviders(<AppRoutes />, { route: '/privacy-policy' })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Privacy Policy' }),
    ).toBeInTheDocument()
  })

  it('renders the Italian pages under /it', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    const { i18n } = renderWithProviders(<AppRoutes />, {
      route: '/it/contacts',
    })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Contatti' }),
    ).toBeInTheDocument()
    expect(i18n.language).toBe('it')
  })

  it('lazy-loads the Italian detail pages', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    renderWithProviders(<AppRoutes />, { route: '/it/projects/data-pipeline' })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pipeline dati' }),
    ).toBeInTheDocument()
  })

  it('renders the not found page in Italian under /it', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    renderWithProviders(<AppRoutes />, { route: '/it/nope' })

    expect(await screen.findByText('404')).toBeInTheDocument()
    expect(
      screen.getByText('La pagina che cerchi non esiste.'),
    ).toBeInTheDocument()
  })

  it('moves to the same page in the other language from the switch', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    const { i18n } = renderWithProviders(<AppRoutes />, {
      route: '/it/contacts',
    })
    await screen.findByRole('heading', { level: 1, name: 'Contatti' })

    await userEvent.click(screen.getAllByRole('button', { name: 'English' })[0])

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Contacts' }),
    ).toBeInTheDocument()
    expect(i18n.language).toBe('en')
  })

  it('keeps the page mounted when the language switches', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')
    renderWithProviders(<AppRoutes />, { route: '/contacts' })
    await screen.findByRole('heading', { level: 1, name: 'Contacts' })
    const main = screen.getByRole('main')

    await userEvent.click(
      screen.getAllByRole('button', { name: 'Italiano' })[0],
    )
    await screen.findByRole('heading', { level: 1, name: 'Contatti' })

    // Same element: an emptied page would send the reader back to the top.
    expect(screen.getByRole('main')).toBe(main)
    localStorage.clear()
  })

  it('sends a visitor who prefers Italian to the Italian page on arrival', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'it')
    renderWithProviders(<AppRoutes />, { route: '/contacts' })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Contatti' }),
    ).toBeInTheDocument()
    localStorage.clear()
  })

  it('keeps an Italian URL for a visitor who prefers English', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')
    renderWithProviders(<AppRoutes />, { route: '/it/contacts' })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Contatti' }),
    ).toBeInTheDocument()
    localStorage.clear()
  })

  it('renders the admin dashboard for an administrator', async () => {
    mockUseAuth.mockReturnValue(adminAuth)
    renderWithProviders(<AppRoutes />, { route: '/admin' })

    expect(
      await screen.findByRole('navigation', { name: 'Admin' }),
    ).toBeInTheDocument()
  })

  it('blocks the admin area for non-admins', () => {
    mockUseAuth.mockReturnValue({ ...adminAuth, isAdmin: false })
    renderWithProviders(<AppRoutes />, { route: '/admin' })

    expect(screen.getByText('Access denied')).toBeInTheDocument()
  })
})
