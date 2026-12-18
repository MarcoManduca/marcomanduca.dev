import { yearsSince } from './yearsSince'

describe('yearsSince', () => {
  it('counts completed years from the earliest month', () => {
    const today = new Date(2026, 11, 18)

    expect(yearsSince(['2020-11', '2019-09'], today)).toBe(7)
  })

  it('grows in the start month, not on the first of January', () => {
    const months = ['2019-09']

    expect(yearsSince(months, new Date(2027, 0, 1))).toBe(7)
    expect(yearsSince(months, new Date(2027, 7, 31))).toBe(7)
    expect(yearsSince(months, new Date(2027, 8, 1))).toBe(8)
  })
})
