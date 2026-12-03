import { LANGUAGE_STORAGE_KEY, preferredLanguage } from './preferredLanguage'

const browserLanguage = (language: string) =>
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(language)

describe('preferredLanguage', () => {
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('prefers the last language shown on this device', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'it')
    browserLanguage('en-US')

    expect(preferredLanguage()).toBe('it')
  })

  it('falls back to the browser language', () => {
    browserLanguage('it-IT')

    expect(preferredLanguage()).toBe('it')
  })

  it('reads any other language as English', () => {
    browserLanguage('de-DE')

    expect(preferredLanguage()).toBe('en')
  })
})
