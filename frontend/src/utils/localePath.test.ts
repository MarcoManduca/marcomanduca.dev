import { localePath, splitLocale } from './localePath'

describe('localePath', () => {
  it('keeps English pages at the unprefixed URLs', () => {
    expect(localePath('/', 'en')).toBe('/')
    expect(localePath('/projects/deep-layers', 'en')).toBe(
      '/projects/deep-layers',
    )
  })

  it('puts Italian pages under /it', () => {
    expect(localePath('/', 'it')).toBe('/it')
    expect(localePath('/about-me#experience', 'it')).toBe(
      '/it/about-me#experience',
    )
  })
})

describe('splitLocale', () => {
  it('reads Italian from the /it prefix', () => {
    expect(splitLocale('/it')).toEqual({ language: 'it', path: '/' })
    expect(splitLocale('/it/projects/x')).toEqual({
      language: 'it',
      path: '/projects/x',
    })
  })

  it('reads every other path as English', () => {
    expect(splitLocale('/')).toEqual({ language: 'en', path: '/' })
    expect(splitLocale('/items')).toEqual({ language: 'en', path: '/items' })
  })
})
