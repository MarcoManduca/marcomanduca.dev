import { formatCount } from './formatCount'

describe('formatCount', () => {
  it.each([
    ['en', 1000, '1,000'],
    ['it', 1000, '1.000'],
    ['it', 3, '3'],
  ] as const)('writes the %s count %d as %s', (language, value, text) => {
    expect(formatCount(value, language)).toBe(text)
  })
})
