/** Months from year 0 to a `YYYY-MM` month: turns months into plain numbers. */
const toMonths = (month: string) => {
  const [year, monthOfYear] = month.split('-').map(Number)
  return year * 12 + monthOfYear - 1
}

/**
 * Completed years from the earliest `YYYY-MM` month to `today`, as a CV
 * counts them: the count grows in the start month, not on the first of
 * January.
 */
export const yearsSince = (months: string[], today = new Date()) => {
  const start = Math.min(...months.map(toMonths))
  const now = today.getFullYear() * 12 + today.getMonth()
  return Math.floor((now - start) / 12)
}
