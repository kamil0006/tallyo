import type { DemoEvent } from '../context/EventsContext'
import { formatLocalYmd, parseLocalYmd } from './localDate'

type Step = { days: number } | { months: number }

function recurrenceStep(event: DemoEvent): Step | null {
  const interval = Math.max(1, event.recurrenceInterval ?? 1)
  switch (event.recurrenceType) {
    case 'daily':
      return { days: 1 }
    case 'weekly':
      return { days: 7 }
    case 'monthly':
      return { months: 1 }
    case 'yearly':
      return { months: 12 }
    case 'custom':
      switch (event.recurrenceUnit) {
        case 'week':
          return { days: 7 * interval }
        case 'month':
          return { months: interval }
        case 'year':
          return { months: 12 * interval }
        default:
          return { days: interval }
      }
    default:
      return null
  }
}

/** The nth repeat, always counted from the first date: the 31st becomes the 28th in February and is the 31st again in March. */
function occurrence(base: Date, step: Step, n: number): Date {
  if ('days' in step) return new Date(base.getFullYear(), base.getMonth(), base.getDate() + n * step.days)
  const month = base.getMonth() + n * step.months
  const lastDay = new Date(base.getFullYear(), month + 1, 0).getDate()
  return new Date(base.getFullYear(), month, Math.min(base.getDate(), lastDay))
}

/** A repeat number at or just before the given day, so that old events need no counting from the start. */
function firstIndexNear(base: Date, step: Step, day: Date): number {
  const distance =
    'days' in step
      ? (day.getTime() - base.getTime()) / 86_400_000 / step.days
      : ((day.getFullYear() - base.getFullYear()) * 12 + day.getMonth() - base.getMonth()) / step.months
  return Math.max(0, Math.floor(distance) - 1)
}

/** Events between two days (inclusive), repeating ones listed once per repeat, by day and hour. */
export function expandRecurringEvents(events: DemoEvent[], start: string, end: string): DemoEvent[] {
  const expanded: DemoEvent[] = []
  for (const event of events) {
    const step = recurrenceStep(event)
    if (!step) {
      if (event.date >= start && event.date <= end) expanded.push(event)
      continue
    }
    const base = parseLocalYmd(event.date)
    const last = event.recurrenceUntil && event.recurrenceUntil < end ? event.recurrenceUntil : end
    for (let n = firstIndexNear(base, step, parseLocalYmd(start)); ; n++) {
      const date = formatLocalYmd(occurrence(base, step, n))
      if (date > last) break
      if (date >= start) expanded.push({ ...event, id: `${event.id}::${date}`, date, sourceEventId: event.id })
    }
  }
  const order = (e: DemoEvent) => `${e.date} ${e.time ?? ''}`
  return expanded.sort((a, b) => order(a).localeCompare(order(b)) || a.title.localeCompare(b.title))
}
