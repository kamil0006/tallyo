import { describe, expect, it } from 'vitest'
import type { DemoEvent } from '../context/EventsContext'
import { expandRecurringEvents } from './eventRecurrence'

const event = (data: Partial<DemoEvent>): DemoEvent => ({ id: '1', title: 'Test', date: '2026-01-31', ...data })
const dates = (e: DemoEvent, start: string, end: string) => expandRecurringEvents([e], start, end).map((x) => x.date)

describe('expandRecurringEvents', () => {
  it('keeps the 31st after a shorter month', () => {
    expect(dates(event({ recurrenceType: 'monthly' }), '2026-01-01', '2026-05-31')).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
      '2026-05-31',
    ])
  })

  it('still finds a daily event years after it started', () => {
    expect(dates(event({ date: '2015-03-01', recurrenceType: 'daily' }), '2026-12-30', '2026-12-31')).toEqual([
      '2026-12-30',
      '2026-12-31',
    ])
  })

  it('keeps 29 February in leap years', () => {
    expect(dates(event({ date: '2024-02-29', recurrenceType: 'yearly' }), '2027-01-01', '2028-12-31')).toEqual([
      '2027-02-28',
      '2028-02-29',
    ])
  })

  it('stops on the end date and respects a custom interval', () => {
    const e = event({
      date: '2026-12-01',
      recurrenceType: 'custom',
      recurrenceInterval: 2,
      recurrenceUnit: 'week',
      recurrenceUntil: '2026-12-29',
    })
    expect(dates(e, '2026-12-01', '2027-02-01')).toEqual(['2026-12-01', '2026-12-15', '2026-12-29'])
  })

  it('leaves single events outside the range out', () => {
    expect(dates(event({}), '2026-02-01', '2026-02-28')).toEqual([])
  })

  it('puts all-day events before timed ones', () => {
    const list = [event({ id: 'a', time: '09:00', title: 'A' }), event({ id: 'b', title: 'B' })]
    expect(expandRecurringEvents(list, '2026-01-31', '2026-01-31').map((e) => e.title)).toEqual(['B', 'A'])
  })
})
