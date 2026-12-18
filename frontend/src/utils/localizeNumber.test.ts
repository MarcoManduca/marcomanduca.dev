import { localizeNumber } from './localizeNumber'

describe('localizeNumber', () => {
  it.each([
    ['0.72 ± 0.01', '0,72 ± 0,01'],
    ['1,000+', '1.000+'],
    ['97%+', '97%+'],
    ['2015–18', '2015–18'],
    ['v1.', 'v1.'],
  ])('writes %s as %s in Italian', (value, expected) => {
    expect(localizeNumber(value, 'it')).toBe(expected)
  })

  it('leaves the stored English notation as it is in English', () => {
    expect(localizeNumber('1,000.5', 'en')).toBe('1,000.5')
  })
})
