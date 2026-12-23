export type Quarter = 1 | 2 | 3 | 4

/** Dates before this are treated as typos. */
const EARLIEST_YEAR = 2000

const toIndex = (year: number, month: number) => year * 12 + month

export function currentMonthIndex(now = new Date()): number {
  return toIndex(now.getFullYear(), now.getMonth())
}

/** Year of the oldest entry; the current year when there are none. */
export function firstYearOf(dates: Iterable<string | Date | null | undefined>, now = new Date()): number {
  let first = now.getFullYear()
  for (const date of dates) {
    if (!date) continue
    const year = typeof date === 'string' ? Number(date.slice(0, 4)) : date.getFullYear()
    if (year >= EARLIEST_YEAR && year < first) first = year
  }
  return first
}

/** A real month that has already started, e.g. one read from the address bar. */
export function isSelectableMonth(month: number, year: number, now = new Date()): boolean {
  return (
    Number.isInteger(month) &&
    Number.isInteger(year) &&
    month >= 0 &&
    month <= 11 &&
    year >= EARLIEST_YEAR &&
    toIndex(year, month) <= currentMonthIndex(now)
  )
}

/** Months, quarters and years from the current one back to the start of `firstYear`, newest first. */
export function buildPeriodOptions(firstYear: number, currentIndex: number) {
  const currentYear = Math.floor(currentIndex / 12)
  const start = Math.min(firstYear, currentYear)

  const months: { month: number; year: number }[] = []
  const quarters: { quarter: Quarter; year: number }[] = []
  const years: number[] = []
  for (let i = currentIndex; i >= toIndex(start, 0); i--) {
    const month = i % 12
    const year = Math.floor(i / 12)
    months.push({ month, year })
    if (month % 3 === 0) quarters.push({ quarter: (month / 3 + 1) as Quarter, year })
    if (month === 0) years.push(year)
  }
  return { months, quarters, years }
}
