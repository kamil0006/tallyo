import { describe, it, expect } from 'vitest'
import type { HabitItem } from '../context/HabitsContext'
import type { HabitCheckInStatus } from './api/habitsApi'
import {
  getCurrentStreak,
  getLongestStreak,
  getPeriodProgress,
  isHabitDueToday,
  summarizeHabitsToday,
} from './habitUtils'

/** Monday. */
const TODAY = '2026-12-21'

const habit = (
  days: Record<string, HabitCheckInStatus | number>,
  overrides: Partial<HabitItem> = {}
): HabitItem => ({
  id: 'h1',
  name: 'Reading',
  category: null,
  color: null,
  scheduleType: 'daily',
  scheduleDays: [],
  weeklyTarget: null,
  monthlyTarget: null,
  unit: null,
  targetPerDay: null,
  createdAt: '2026-12-01',
  archivedAt: null,
  checkIns: Object.entries(days).map(([date, v]) => ({
    id: date,
    date,
    value: typeof v === 'number' ? v : null,
    status: typeof v === 'number' ? 'done' : v,
    note: null,
  })),
  ...overrides,
})

describe('streaks', () => {
  it('survives an open today', () => {
    expect(getCurrentStreak(habit({ '2026-12-20': 'done', '2026-12-19': 'done' }), TODAY)).toBe(2)
  })

  it('ends when today is marked missed or yesterday is empty', () => {
    expect(getCurrentStreak(habit({ [TODAY]: 'missed', '2026-12-20': 'done' }), TODAY)).toBe(0)
    expect(getCurrentStreak(habit({ '2026-12-19': 'done' }), TODAY)).toBe(0)
  })

  it('passes over excused days', () => {
    const h = habit({ [TODAY]: 'done', '2026-12-20': 'skipped', '2026-12-19': 'done' })
    expect(getCurrentStreak(h, TODAY)).toBe(2)
    expect(getLongestStreak(h, TODAY)).toBe(2)
  })

  it('passes over days outside the weekday plan', () => {
    const h = habit(
      { [TODAY]: 'done', '2026-12-18': 'done' },
      { scheduleType: 'weekdays', scheduleDays: [1, 2, 3, 4, 5] }
    )
    expect(getCurrentStreak(h, TODAY)).toBe(2)
  })

  it('does not count a day below the daily target', () => {
    const h = habit({ '2026-12-20': 5, '2026-12-19': 10 }, { targetPerDay: 10, unit: 'km' })
    expect(getCurrentStreak(h, TODAY)).toBe(0)
    expect(getLongestStreak(h, TODAY)).toBe(1)
  })
})

describe('today', () => {
  it('counts a weekly target from Monday', () => {
    const h = habit(
      { [TODAY]: 'done', '2026-12-20': 'done' },
      { scheduleType: 'weekly', weeklyTarget: 3 }
    )
    expect(getPeriodProgress(h, TODAY)).toEqual({ period: 'week', done: 1, target: 3 })
  })

  it('drops a weekly habit once its target is met, unless it was completed today', () => {
    const weekly = { scheduleType: 'weekly', weeklyTarget: 1 } as const
    expect(isHabitDueToday(habit({ '2026-12-21': 'done' }, weekly), '2026-12-22')).toBe(false)
    expect(isHabitDueToday(habit({ '2026-12-22': 'done' }, weekly), '2026-12-22')).toBe(true)
  })

  it('leaves archived, unplanned and excused habits out of the tally', () => {
    const summary = summarizeHabitsToday(
      [
        habit({ [TODAY]: 'done' }),
        habit({}),
        habit({ [TODAY]: 'skipped' }),
        habit({}, { archivedAt: '2026-12-10' }),
        habit({}, { scheduleType: 'weekdays', scheduleDays: [0] }),
      ],
      TODAY
    )
    expect(summary).toEqual({ done: 1, total: 2 })
  })
})
