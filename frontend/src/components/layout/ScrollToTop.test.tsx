import { useEffect, useState } from 'react'

import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, Route, Routes } from 'react-router'

import { renderWithProviders } from '@/test/utils'

import { ScrollToTop } from './ScrollToTop'

/** A section that renders a moment later, like a lazy page after its data. */
const LateSection = () => {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 20)
    return () => clearTimeout(timer)
  }, [])
  return ready ? <h2 id="lab">Lab</h2> : null
}

const Pages = () => (
  <>
    <ScrollToTop />
    <Routes>
      <Route path="/" element={<Link to="/next">Next page</Link>} />
      <Route
        path="/next"
        element={
          <>
            <Link to="/anchored#section">Anchored page</Link>
            <Link to="/late#lab">Late page</Link>
            <Link to="/it/next">Italiano</Link>
          </>
        }
      />
      <Route path="/it/next" element={<p>Pagina</p>} />
      <Route path="/anchored" element={<h2 id="section">Section</h2>} />
      <Route path="/late" element={<LateSection />} />
    </Routes>
  </>
)

describe('ScrollToTop', () => {
  beforeEach(() => {
    vi.mocked(window.scrollTo).mockClear()
    vi.mocked(Element.prototype.scrollIntoView).mockClear()
  })

  it('scrolls the window to the top when the pathname changes', async () => {
    renderWithProviders(<Pages />)
    vi.mocked(window.scrollTo).mockClear()

    await userEvent.click(screen.getByRole('link', { name: 'Next page' }))

    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('keeps the scroll position when only the language changes', async () => {
    renderWithProviders(<Pages />, { route: '/next' })
    vi.mocked(window.scrollTo).mockClear()

    await userEvent.click(screen.getByRole('link', { name: 'Italiano' }))

    expect(screen.getByText('Pagina')).toBeInTheDocument()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('scrolls the hash target into view instead of jumping to the top', async () => {
    renderWithProviders(<Pages />, { route: '/next' })
    vi.mocked(window.scrollTo).mockClear()

    await userEvent.click(screen.getByRole('link', { name: 'Anchored page' }))

    expect(Element.prototype.scrollIntoView).toHaveBeenCalledOnce()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('holds the hash target in place until the reader does something', async () => {
    let resizePage = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resizePage = callback
        }
        observe() {}
        disconnect = disconnect
      },
    )
    const scrollBy = vi
      .spyOn(window, 'scrollBy')
      .mockImplementation(() => undefined)
    renderWithProviders(<Pages />, { route: '/anchored#section' })
    const section = screen.getByRole('heading', { name: 'Section' })
    resizePage()

    section.getBoundingClientRect = () => ({ top: 700 }) as DOMRect
    resizePage()
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith(0, 700)
    expect(disconnect).not.toHaveBeenCalled()

    await userEvent.click(section)
    expect(disconnect).toHaveBeenCalled()

    vi.unstubAllGlobals()
    scrollBy.mockRestore()
  })

  it('scrolls to a hash target that renders after the page', async () => {
    renderWithProviders(<Pages />, { route: '/next' })
    vi.mocked(window.scrollTo).mockClear()

    await userEvent.click(screen.getByRole('link', { name: 'Late page' }))

    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
    await waitFor(() =>
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledOnce(),
    )
  })
})
