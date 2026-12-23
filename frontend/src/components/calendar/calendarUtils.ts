import type { DemoEvent } from '../../context/EventsContext'
import { formatLocalYmd, parseLocalYmd, shiftYmd } from '../../lib/localDate'
import type { TodoItem } from '../../lib/todoDomain'

export type CalendarView = 'month' | 'week'

/** One thing on the calendar: an event or a task with a due date. */
export type CalendarEntry = {
  id: string
  day: string
  time?: string
  title: string
} & ({ kind: 'event'; color: string; category?: string; event: DemoEvent } | { kind: 'task'; todo: TodoItem })

export const NO_CATEGORY_COLOR = '#6b7280'

export const EVENT_COLORS = [
  '#82a7cf', '#3b82f6', '#06b6d4', '#0d9488', '#63b28f', '#84cc16',
  '#c9a35c', '#d97706', '#dc2626', '#e11d48', '#b58cc4', '#9d4edd',
]

export function isYmd(value: string | null): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && formatLocalYmd(parseLocalYmd(value)) === value
}

export function startOfWeek(ymd: string): string {
  return shiftYmd(ymd, -((parseLocalYmd(ymd).getDay() + 6) % 7))
}

/** Days to draw: the week, or every week that touches the month. Weeks start on Monday. */
export function visibleDays(ymd: string, view: CalendarView): string[] {
  if (view === 'week') {
    const start = startOfWeek(ymd)
    return Array.from({ length: 7 }, (_, i) => shiftYmd(start, i))
  }
  const date = parseLocalYmd(ymd)
  const start = startOfWeek(formatLocalYmd(new Date(date.getFullYear(), date.getMonth(), 1)))
  const lastDay = formatLocalYmd(new Date(date.getFullYear(), date.getMonth() + 1, 0))
  const days: string[] = []
  for (let day = start; day <= lastDay || days.length % 7 !== 0; day = shiftYmd(day, 1)) days.push(day)
  return days
}

/** The same weekday a week away, or the first of the next or previous month (today, when it is that month). */
export function stepPeriod(ymd: string, view: CalendarView, direction: 1 | -1, today: string): string {
  if (view === 'week') return shiftYmd(ymd, 7 * direction)
  const date = parseLocalYmd(ymd)
  const first = formatLocalYmd(new Date(date.getFullYear(), date.getMonth() + direction, 1))
  return first.slice(0, 7) === today.slice(0, 7) ? today : first
}

/** By day, all-day things first, then by hour; finished tasks last. */
export function compareEntries(a: CalendarEntry, b: CalendarEntry): number {
  const order = (e: CalendarEntry) => `${e.day} ${e.kind === 'task' && e.todo.done ? 1 : 0} ${e.time ?? ''}`
  return order(a).localeCompare(order(b)) || a.title.localeCompare(b.title)
}
