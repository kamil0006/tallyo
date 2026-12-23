import { describe, expect, it } from 'vitest'
import { isYmd, stepPeriod, visibleDays } from './calendarUtils'

describe('visibleDays', () => {
  it('covers whole weeks around the month', () => {
    const days = visibleDays('2026-12-22', 'month')
    expect([days[0], days.at(-1), days.length]).toEqual(['2026-11-30', '2027-01-03', 35])
  })

  it('needs only four rows for a February that starts on Monday', () => {
    expect(visibleDays('2027-02-10', 'month')).toHaveLength(28)
  })

  it('crosses the year in a week', () => {
    const days = visibleDays('2027-01-01', 'week')
    expect([days[0], days[6]]).toEqual(['2026-12-28', '2027-01-03'])
  })
})

describe('stepPeriod', () => {
  it('goes to the first day of a neighbouring month, or to today', () => {
    expect(stepPeriod('2026-12-31', 'month', 1, '2026-12-22')).toBe('2027-01-01')
    expect(stepPeriod('2027-01-01', 'month', -1, '2026-12-22')).toBe('2026-12-22')
  })
})

describe('isYmd', () => {
  it('rejects dates that do not exist', () => {
    expect(isYmd('2026-02-30')).toBe(false)
    expect(isYmd('abc')).toBe(false)
    expect(isYmd('2026-02-28')).toBe(true)
  })
})
