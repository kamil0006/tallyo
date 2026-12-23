import { describe, expect, it } from 'vitest'
import { buildPeriodOptions, currentMonthIndex, firstYearOf, isSelectableMonth } from './periodOptions'

const january = new Date(2027, 0, 5)

describe('firstYearOf', () => {
  it('takes the oldest entry and ignores future, empty and mistyped dates', () => {
    expect(firstYearOf(['2026-03-01', '2025-12-31T00:00:00.000Z', '2030-01-01', '', null, '0026-01-01'], january)).toBe(2025)
  })

  it('falls back to the current year', () => {
    expect(firstYearOf([], january)).toBe(2027)
  })
})

describe('buildPeriodOptions', () => {
  it('reaches back into earlier years in January', () => {
    const { months, quarters, years } = buildPeriodOptions(2026, currentMonthIndex(january))
    expect(months).toHaveLength(13)
    expect(months.slice(0, 2)).toEqual([
      { month: 0, year: 2027 },
      { month: 11, year: 2026 },
    ])
    expect(months.at(-1)).toEqual({ month: 0, year: 2026 })
    expect(quarters.map((q) => `${q.quarter}/${q.year}`)).toEqual(['1/2027', '4/2026', '3/2026', '2/2026', '1/2026'])
    expect(years).toEqual([2027, 2026])
  })

  it('includes the running quarter and year, but nothing later', () => {
    const { months, quarters, years } = buildPeriodOptions(2026, currentMonthIndex(new Date(2026, 4, 10)))
    expect(months).toHaveLength(5)
    expect(quarters[0]).toEqual({ quarter: 2, year: 2026 })
    expect(years).toEqual([2026])
  })
})

describe('isSelectableMonth', () => {
  it('rejects future and invalid months', () => {
    expect(isSelectableMonth(11, 2026, january)).toBe(true)
    expect(isSelectableMonth(0, 2027, january)).toBe(true)
    expect(isSelectableMonth(1, 2027, january)).toBe(false)
    expect(isSelectableMonth(12, 2026, january)).toBe(false)
    expect(isSelectableMonth(NaN, 2026, january)).toBe(false)
  })
})
