import { holdPosition } from './holdPosition'

/** Stands in for the browser's observer: the test resizes the page. */
let resizePage: () => void
const disconnect = vi.fn()

class FakeResizeObserver {
  constructor(callback: () => void) {
    resizePage = callback
  }
  observe() {}
  disconnect = disconnect
}

/** An element at `top` px from the top of the viewport. */
const elementAt = (top: number) => {
  const element = document.createElement('section')
  const move = (y: number) => {
    element.getBoundingClientRect = () => ({ top: y }) as DOMRect
  }
  move(top)
  return { element, move }
}

describe('holdPosition', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined)
    disconnect.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('scrolls by as much as the page above has grown', () => {
    const { element, move } = elementAt(96)
    holdPosition(element, 1000)
    resizePage()
    expect(window.scrollBy).not.toHaveBeenCalled()

    move(1596)
    resizePage()

    expect(window.scrollBy).toHaveBeenCalledExactlyOnceWith(0, 1500)
  })

  it('lets go when told to, or after the timeout', () => {
    const { element } = elementAt(96)

    holdPosition(element, 1000)()
    expect(disconnect).toHaveBeenCalledOnce()

    holdPosition(element, 1000)
    vi.advanceTimersByTime(1000)
    expect(disconnect).toHaveBeenCalledTimes(2)
  })

  it('does nothing where the browser cannot watch the page', () => {
    vi.stubGlobal('ResizeObserver', undefined)

    expect(holdPosition(elementAt(96).element, 1000)()).toBeUndefined()
  })
})
