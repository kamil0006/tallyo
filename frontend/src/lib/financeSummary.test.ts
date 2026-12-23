import { describe, expect, it } from 'vitest'
import type { ScheduledExpenseLike } from './expensesUtils'
import {
  amountToInput,
  cumulativeByDay,
  nextPaymentDate,
  parseAmount,
  plannedAfter,
  previousMonth,
  sumByCategory,
  summarize,
  topExpenses,
  upcomingPayments,
  weekdayTotals,
} from './financeSummary'

const cost = (over: Partial<ScheduledExpenseLike> = {}): ScheduledExpenseLike => ({
  id: 's1',
  name: 'Czynsz',
  amount: 1000,
  category: 'Mieszkanie',
  dayOfMonth: 25,
  active: true,
  ...over,
})
const expense = (id: string, name: string, amount: number, date: string, category = 'Jedzenie') => ({
  id,
  name,
  amount,
  date,
  category,
})

const lists = {
  expenses: [
    expense('1', 'Lidl', 100, '2026-12-07'),
    expense('2', 'lidl ', 50, '2026-12-13'),
    expense('3', 'Paliwo', 200, '2026-11-30', 'Transport'),
  ],
  scheduled: [cost()],
  income: [
    { date: '2026-12-01', amount: 4000 },
    { date: '2026-11-01', amount: 3000 },
  ],
}

describe('summarize', () => {
  it('counts one month together with recurring costs', () => {
    const s = summarize(lists, [{ month: 11, year: 2026 }])
    expect([s.incomeTotal, s.expensesTotal, s.balance]).toEqual([4000, 1150, 2850])
    expect(plannedAfter(s.expenses, '2026-12-22')).toBe(1000)
    expect(plannedAfter(s.expenses, '2026-12-25')).toBe(0)
  })

  it('adds months up', () => {
    const s = summarize(lists, [
      { month: 10, year: 2026 },
      { month: 11, year: 2026 },
    ])
    expect([s.incomeTotal, s.expensesTotal]).toEqual([7000, 2350])
  })

  it('groups the result', () => {
    const { expenses } = summarize(lists, [{ month: 11, year: 2026 }])
    expect(sumByCategory(expenses)).toEqual([
      { category: 'Mieszkanie', amount: 1000 },
      { category: 'Jedzenie', amount: 150 },
    ])
    expect(topExpenses(expenses, 5)).toEqual([
      { name: 'Czynsz', amount: 1000 },
      { name: 'Lidl', amount: 150 },
    ])
    // 7 Dec 2026 is a Monday, 13 Dec a Sunday, 25 Dec a Friday.
    expect(weekdayTotals(expenses)).toEqual([100, 0, 0, 0, 1000, 0, 50])
    const days = cumulativeByDay(expenses, 31)
    expect([days[5], days[6], days[12], days[30]]).toEqual([0, 100, 150, 1150])
  })
})

it('previousMonth crosses the year', () => {
  expect(previousMonth({ month: 0, year: 2026 })).toEqual({ month: 11, year: 2025 })
})

describe('nextPaymentDate', () => {
  it('keeps a payment due today', () => {
    expect(nextPaymentDate(cost({ dayOfMonth: 22 }), '2026-12-22')).toBe('2026-12-22')
  })
  it('moves to next month, across the year and to shorter months', () => {
    expect(nextPaymentDate(cost({ dayOfMonth: 5 }), '2026-12-22')).toBe('2027-01-05')
    expect(nextPaymentDate(cost({ dayOfMonth: 31 }), '2027-02-01')).toBe('2027-02-28')
  })
  it('skips removed payments and a pause', () => {
    expect(nextPaymentDate(cost({ skippedDates: ['2026-12-25'] }), '2026-12-22')).toBe('2027-01-25')
    expect(nextPaymentDate(cost({ pausedUntil: '2027-01-31' }), '2026-12-22')).toBe('2027-02-25')
  })
})

it('upcomingPayments sorts by the real date and leaves out paused and ended costs', () => {
  const rows = upcomingPayments(
    [
      cost({ id: 'a', dayOfMonth: 2 }),
      cost({ id: 'b', dayOfMonth: 28 }),
      cost({ id: 'c', active: false }),
      cost({ id: 'd', endedAt: '2026-12-01T00:00:00Z' }),
    ],
    '2026-12-22'
  )
  expect(rows.map((r) => [r.cost.id, r.date])).toEqual([
    ['b', '2026-12-28'],
    ['a', '2027-01-02'],
  ])
})

it('parseAmount reads what people type', () => {
  expect(['1 234,50', '12.5', '-3', '0,105', '', 'abc', '1,2,3'].map(parseAmount)).toEqual([
    1234.5, 12.5, -3, 0.11, null, null, null,
  ])
  expect(amountToInput(1234.5)).toBe('1234,5')
})
