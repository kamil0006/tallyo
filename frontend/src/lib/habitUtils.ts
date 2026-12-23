import type { TFunction } from 'i18next'
import type { HabitItem } from '../context/HabitsContext'
import { activeDateLocale, formatLocalYmd, parseLocalYmd, shiftYmd, todayYmd } from './localDate'
import type { HabitCheckInStatus, HabitScheduleType } from './api/habitsApi'

/** Default habit chart range (last N days). */
export const HABIT_CHART_DEFAULT_DAYS = 30

export const HABIT_ACCENT_STORAGE_KEY = 'tallyo-habit-accents-v1'

export const CHECK_IN_STATUS_ORDER: HabitCheckInStatus[] = ['done', 'missed', 'skipped']

/** Day status label — translated; `t` comes from useTranslation('habits'). */
export function checkInStatusLabel(t: TFunction, status: HabitCheckInStatus): string {
  return t(`checkInStatus.${status}`)
}

export const SCHEDULE_TYPE_ORDER: HabitScheduleType[] = ['daily', 'weekdays', 'weekly', 'monthly']

/** Schedule type label — translated; `t` comes from useTranslation('habits'). */
export function scheduleTypeLabel(t: TFunction, type: HabitScheduleType): string {
  return t(`schedule.label.${type}`)
}

/** Habit accent palette (hex); grid + chart. Color labels — translated separately. */
export const HABIT_ACCENT_PRESETS = [
  { id: 'green', hex: '#63b28f' },
  { id: 'cyan', hex: '#82a7cf' },
  { id: 'magenta', hex: '#b58cc4' },
  { id: 'amber', hex: '#c9a35c' },
  { id: 'violet', hex: '#a78bfa' },
  { id: 'emerald', hex: '#34d399' },
  { id: 'lime', hex: '#bef264' },
  { id: 'orange', hex: '#fb923c' },
  { id: 'rose', hex: '#fb7185' },
  { id: 'sky', hex: '#38bdf8' },
  { id: 'coral', hex: '#f87171' },
  { id: 'white', hex: '#e2e8f0' },
] as const

export type HabitAccentId = (typeof HABIT_ACCENT_PRESETS)[number]['id']

export function habitAccentLabel(t: TFunction, id: HabitAccentId): string {
  return t(`accents.${id}`)
}

export function hexAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  if (h.length !== 6) return hex
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

export function resolveHabitAccentHex(
  choiceByHabit: Record<string, string>,
  habitId: string,
  fallbackId: HabitAccentId = HABIT_ACCENT_PRESETS[0].id
): string {
  const id = choiceByHabit[habitId] ?? fallbackId
  return HABIT_ACCENT_PRESETS.find((p) => p.id === id)?.hex ?? HABIT_ACCENT_PRESETS[0].hex
}

export function defaultHabitAccentId(seed: string): HabitAccentId {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return HABIT_ACCENT_PRESETS[hash % HABIT_ACCENT_PRESETS.length].id
}

export function readHabitAccentStorage(): Record<string, string> {
  try {
    const raw = localStorage.getItem(HABIT_ACCENT_STORAGE_KEY)
    if (!raw) return {}
    const o = JSON.parse(raw) as Record<string, string>
    return o && typeof o === 'object' ? o : {}
  } catch {
    return {}
  }
}

export function writeHabitAccentStorage(next: Record<string, string>) {
  try {
    localStorage.setItem(HABIT_ACCENT_STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
}

export type HabitChartPeriod = '30d' | '90d' | 'month' | 'year' | 'all'

export type HabitChartPoint = {
  label: string
  /** Realizacja 0–100 % (cel dnia lub okno binarne). */
  pct: number
  fullDate?: string
  /** Dla binarnych (dzienne widoki): ile dni zaliczono w przesuwnym oknie wykresu. */
  rollingDone?: number
}
/** Short day labels (getDay(): 0 = Sun … 6 = Sat). English ones generated dynamically via Intl. */
const WEEKDAY_SHORT_PL = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So']
/** With the preposition, for phrases like "w środę" / "we wtorek" (Polish only). */
const WEEKDAY_ACCUSATIVE_PL = [
  'w niedzielę',
  'w poniedziałek',
  'we wtorek',
  'w środę',
  'w czwartek',
  'w piątek',
  'w sobotę',
]
/** Reference Sunday — for generating English day names via Intl. */
const WEEKDAY_REFERENCE_SUNDAY = new Date(2023, 0, 1)

export function weekdayShortLabels(language: string): string[] {
  if (language === 'pl') return WEEKDAY_SHORT_PL
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(WEEKDAY_REFERENCE_SUNDAY)
    d.setDate(d.getDate() + i)
    return d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2)
  })
}

export function weekdayShortLabelsMondayFirst(language: string): string[] {
  const sundayFirst = weekdayShortLabels(language)
  return [...sundayFirst.slice(1), sundayFirst[0]]
}

export function weekdayDisplayName(language: string, weekdayIdx: number): string {
  if (language === 'pl') return WEEKDAY_ACCUSATIVE_PL[weekdayIdx]
  const d = new Date(WEEKDAY_REFERENCE_SUNDAY)
  d.setDate(d.getDate() + weekdayIdx)
  return d.toLocaleDateString('en-US', { weekday: 'long' })
}

/** For "all history" — above this many days the daily chart switches to weeks (readability). */
export const CHART_ALL_MAX_DAILY_POINTS = 200

export function formatMonthKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export function parseMonthKey(key: string): Date {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1)
}

export function formatMonthLabel(key: string): string {
  return parseMonthKey(key).toLocaleDateString(activeDateLocale(), {
    month: 'long',
    year: 'numeric',
  })
}

export function sanitizeGoalNumber(val: string): string {
  let s = val.replace(/[^0-9,.]/g, '')
  const parts = s.split(/[.,]/)
  if (parts.length > 2) {
    s = parts[0] + ',' + parts.slice(1).join('')
  } else if (parts.length === 2 && (s.includes(',') && s.includes('.'))) {
    s = parts[0] + ',' + parts[1]
  }
  if (s.length > 1 && s[0] === '0' && s[1] !== '.' && s[1] !== ',') {
    s = s.replace(/^0+/, '') || '0'
  }
  if (/^0+$/.test(s)) s = '0'
  return s
}

export function parseGoalNumber(val: string): number {
  return parseFloat(val.replace(',', '.')) || 0
}

export function isMeasurableHabit(h: HabitItem): boolean {
  return h.targetPerDay != null || !!(h.unit && h.unit.trim())
}

export function checkInForDay(habit: HabitItem, date: string) {
  return habit.checkIns.find((c) => c.date === date)
}

export function habitDayIsDone(habit: HabitItem, date: string): boolean {
  const checkIn = checkInForDay(habit, date)
  if (!checkIn || checkIn.status !== 'done') return false
  if (isMeasurableHabit(habit) && habit.targetPerDay != null && habit.targetPerDay > 0) {
    return (checkIn.value ?? 0) >= habit.targetPerDay
  }
  return true
}

export function habitDayHasDoneEntry(habit: HabitItem, date: string): boolean {
  return checkInForDay(habit, date)?.status === 'done'
}

export function habitScheduledOnDate(habit: HabitItem, date: string): boolean {
  const d = parseLocalYmd(date)
  if (habit.scheduleType === 'weekdays') return habit.scheduleDays.includes(d.getDay())
  return true
}

export function formatHabitSchedule(t: TFunction, language: string, habit: HabitItem): string {
  if (habit.scheduleType === 'weekdays') {
    const dayLetters = weekdayShortLabels(language)
    const days = habit.scheduleDays.length
      ? habit.scheduleDays.map((d) => dayLetters[d]).join(', ')
      : t('schedule.noDays')
    return t('schedule.planWeekdays', { days })
  }
  if (habit.scheduleType === 'weekly') {
    return t('schedule.planWeekly', { count: habit.weeklyTarget ?? 1 })
  }
  if (habit.scheduleType === 'monthly') {
    return t('schedule.planMonthly', { count: habit.monthlyTarget ?? 1 })
  }
  return t('schedule.planDaily')
}


export function expectedHabitCountInWindow(habit: HabitItem, days: number, scheduledDays: number): number {
  if (habit.scheduleType === 'weekly') {
    return Math.max(1, Math.ceil(days / 7) * (habit.weeklyTarget ?? 1))
  }
  if (habit.scheduleType === 'monthly') {
    return Math.max(1, Math.ceil(days / 30) * (habit.monthlyTarget ?? 1))
  }
  return scheduledDays
}

/** How many times the habit was completed on a given weekday in history (0 = Sun … 6 = Sat). */
export function countCompletionsByWeekday(habit: HabitItem, measurable: boolean): number[] {
  const counts = [0, 0, 0, 0, 0, 0, 0]
  for (const c of habit.checkIns) {
    const w = parseLocalYmd(String(c.date).split('T')[0]).getDay()
    if (c.status !== 'done') continue
    if (measurable) {
      if (c.value != null && c.value > 0) counts[w]++
    } else {
      counts[w]++
    }
  }
  return counts
}

export function weekdayCountTitle(t: TFunction, language: string, weekdayIdx: number, n: number): string {
  const name = weekdayDisplayName(language, weekdayIdx)
  return t('detail.weekday.countTitle', { count: n, day: name })
}

export function pluralDays(t: TFunction, n: number): string {
  return t('common.dayCount', { count: n })
}

export function goalStatusChip(t: TFunction, pct: number): { label: string; cls: string } | null {
  if (pct >= 100) return { label: t('goalStatus.completed'), cls: 'border-(--positive)/40 bg-(--positive)/10 text-(--positive)' }
  if (pct >= 75) return { label: t('goalStatus.close'), cls: 'border-(--warning)/40 bg-(--warning)/10 text-(--warning)' }
  return null
}

export function goalQuickStep(target: number): number {
  if (target >= 1000) return 100
  if (target >= 100) return 10
  return 1
}

/** Height of the cell's green fill: 0–100% relative to the daily goal, or "has an entry". */
export function dayFillPercent(habit: HabitItem, value: number | null | undefined): number {
  if (value == null || value <= 0) return 0
  if (habit.targetPerDay != null && habit.targetPerDay > 0) {
    return Math.min(100, (value / habit.targetPerDay) * 100)
  }
  return 100
}

/**
 * Rolling window for a binary habit on the chart (daily / month).
 * Wider than a week — so 7 in a row doesn't immediately give 100% (full scale = all days in the window completed).
 */
export const BINARY_CHART_ROLLING_DAYS = 14

export function binaryRollingWindowMeta(habit: HabitItem, endDate: Date): { pct: number; done: number } {
  let done = 0
  for (let i = 0; i < BINARY_CHART_ROLLING_DAYS; i++) {
    const d = new Date(
      endDate.getFullYear(),
      endDate.getMonth(),
      endDate.getDate()
    )
    d.setDate(d.getDate() - i)
    const key = formatLocalYmd(d)
    if (habitDayHasDoneEntry(habit, key)) done++
  }
  return { pct: (done / BINARY_CHART_ROLLING_DAYS) * 100, done }
}

/** Start of history for stats / "all history": min(createdAt, oldest entry). */
export function getHabitHistoryStart(habit: HabitItem): Date {
  let minYmd = habit.createdAt.split('T')[0]
  if (habit.checkIns.length > 0) {
    const sorted = [...habit.checkIns].sort((a, b) => a.date.localeCompare(b.date))
    if (sorted[0].date < minYmd) minYmd = sorted[0].date
  }
  const d = parseLocalYmd(minYmd)
  d.setHours(12, 0, 0, 0)
  return d
}

/** Average completion 0–100 by weekday (every calendar day from history start until today). */
export function computeWeekdayStats(
  habit: HabitItem,
  measurable: boolean
): { avg: number[]; bestIdx: number | null; maxAvg: number } {
  const start = getHabitHistoryStart(habit)
  const end = new Date()
  end.setHours(12, 0, 0, 0)
  const sum = [0, 0, 0, 0, 0, 0, 0]
  const cnt = [0, 0, 0, 0, 0, 0, 0]
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const w = d.getDay()
    cnt[w]++
    const key = formatLocalYmd(d)
    if (measurable) {
      const checkIn = checkInForDay(habit, key)
      sum[w] += checkIn?.status === 'done' ? dayFillPercent(habit, checkIn.value) : 0
    } else {
      sum[w] += habitDayHasDoneEntry(habit, key) ? 100 : 0
    }
  }
  const avg = [0, 1, 2, 3, 4, 5, 6].map((i) => (cnt[i] ? sum[i] / cnt[i] : 0))
  let bestIdx: number | null = null
  let maxAvg = -1
  for (let i = 0; i < 7; i++) {
    if (cnt[i] === 0) continue
    if (avg[i] > maxAvg) {
      maxAvg = avg[i]
      bestIdx = i
    }
  }
  if (bestIdx === null || maxAvg < 0) maxAvg = 0
  return { avg, bestIdx, maxAvg }
}

export function buildHabitChartSeries(
  habit: HabitItem,
  measurable: boolean,
  period: HabitChartPeriod
): HabitChartPoint[] {
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  const locale = activeDateLocale()

  const pushDaily = (d: Date): HabitChartPoint => {
    const key = formatLocalYmd(d)
    let pct: number
    let rollingDone: number | undefined
    if (measurable) {
      const checkIn = checkInForDay(habit, key)
      pct = checkIn?.status === 'done' ? dayFillPercent(habit, checkIn.value) : 0
    } else {
      const meta = binaryRollingWindowMeta(habit, d)
      pct = meta.pct
      rollingDone = meta.done
    }
    return {
      label: d.toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
      pct: Math.min(100, Math.max(0, pct)),
      fullDate: key,
      rollingDone,
    }
  }

  if (period === 'year') {
    const out: HabitChartPoint[] = []
    for (let i = 11; i >= 0; i--) {
      const monthStart = new Date(today.getFullYear(), today.getMonth() - i, 1)
      const y = monthStart.getFullYear()
      const mon = monthStart.getMonth()
      let sum = 0
      let n = 0
      for (let day = 1; day <= 31; day++) {
        const d = new Date(y, mon, day)
        if (d.getMonth() !== mon) break
        if (d > today) break
        n++
        const key = formatLocalYmd(d)
        if (measurable) {
          const checkIn = checkInForDay(habit, key)
          sum += checkIn?.status === 'done' ? dayFillPercent(habit, checkIn.value) : 0
        } else {
          sum += habitDayHasDoneEntry(habit, key) ? 100 : 0
        }
      }
      const pct = n > 0 ? Math.min(100, Math.max(0, sum / n)) : 0
      const label = monthStart.toLocaleDateString(locale, {
        month: 'short',
        year: '2-digit',
      })
      out.push({
        label,
        pct,
        fullDate: formatLocalYmd(new Date(y, mon, 15)),
      })
    }
    return out
  }

  if (period === 'month') {
    const out: HabitChartPoint[] = []
    const y = today.getFullYear()
    const mon = today.getMonth()
    for (let day = 1; day <= 31; day++) {
      const d = new Date(y, mon, day)
      if (d.getMonth() !== mon) break
      if (d > today) break
      out.push(pushDaily(d))
    }
    return out
  }

  if (period === 'all') {
    const start = getHabitHistoryStart(habit)
    const end = new Date(today)
    const dayCount =
      Math.floor((end.getTime() - start.getTime()) / 86400000) + 1

    if (dayCount <= 0) return []

    if (dayCount <= CHART_ALL_MAX_DAILY_POINTS) {
      const out: HabitChartPoint[] = []
      for (let i = 0; i < dayCount; i++) {
        const d = new Date(start)
        d.setHours(12, 0, 0, 0)
        d.setDate(d.getDate() + i)
        if (d > end) break
        out.push(pushDaily(d))
      }
      return out
    }

    const out: HabitChartPoint[] = []
    let chunkStart = new Date(start)
    chunkStart.setHours(12, 0, 0, 0)
    const endT = new Date(end)
    endT.setHours(12, 0, 0, 0)
    while (chunkStart <= endT) {
      const chunkEnd = new Date(chunkStart)
      chunkEnd.setDate(chunkEnd.getDate() + 6)
      if (chunkEnd > endT) chunkEnd.setTime(endT.getTime())
      let sumP = 0
      let n = 0
      for (let d = new Date(chunkStart); d <= chunkEnd; d.setDate(d.getDate() + 1)) {
        n++
        const key = formatLocalYmd(d)
        if (measurable) {
          const checkIn = checkInForDay(habit, key)
          sumP += checkIn?.status === 'done' ? dayFillPercent(habit, checkIn.value) : 0
        } else {
          sumP += binaryRollingWindowMeta(habit, d).pct
        }
      }
      const pct = n > 0 ? Math.min(100, Math.max(0, sumP / n)) : 0
      const label = `${chunkStart.getDate()}.${String(chunkStart.getMonth() + 1).padStart(2, '0')}–${chunkEnd.getDate()}.${String(chunkEnd.getMonth() + 1).padStart(2, '0')}`
      out.push({
        label,
        pct,
        fullDate: formatLocalYmd(chunkEnd),
      })
      chunkStart = new Date(chunkEnd)
      chunkStart.setDate(chunkStart.getDate() + 1)
    }
    return out
  }

  if (period === '90d') {
    const out: HabitChartPoint[] = []
    for (let i = 89; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      out.push(pushDaily(d))
    }
    return out
  }

  const out: HabitChartPoint[] = []
  for (let i = HABIT_CHART_DEFAULT_DAYS - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    out.push(pushDaily(d))
  }
  return out
}

/** Shorter X-axis labels on mobile — day only or abbreviated month. */
export function formatHabitChartAxisTick(
  label: string,
  series: HabitChartPoint[],
  period: HabitChartPeriod
): string {
  // Recharts passes the index among visible ticks, not in the series — look up by label.
  const point = series.find((p) => p.label === label)
  if (period === 'year') {
    const month = point?.fullDate
      ? parseLocalYmd(point.fullDate).toLocaleDateString(activeDateLocale(), { month: 'short' })
      : label.split(/\s+/)[0]
    return month.replace('.', '')
  }
  if (label.includes('–')) {
    const start = label.split('–')[0]?.trim() ?? label
    const day = start.split('.')[0]
    return day || start
  }
  if (point?.fullDate) {
    return String(parseLocalYmd(point.fullDate).getDate())
  }
  const dayPrefix = label.match(/^\d+/)
  return dayPrefix ? dayPrefix[0] : label
}

export function habitChartXAxisInterval(
  seriesLength: number,
  period: HabitChartPeriod,
  mobile: boolean
): number | 'preserveStartEnd' {
  if (!mobile) {
    if (period === 'year') return 0
    if (seriesLength > 48) return Math.max(2, Math.floor(seriesLength / 14))
    if (seriesLength > 28) return Math.max(1, Math.floor(seriesLength / 12))
    return 'preserveStartEnd'
  }
  if (seriesLength <= 1) return 0
  if (period === 'year') return 1
  if (seriesLength <= 7) return 0
  if (seriesLength <= 14) return 1
  return Math.max(2, Math.floor(seriesLength / 5))
}

export function computeHabitWindowStats(habit: HabitItem, days: number) {
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  let planned = 0
  let done = 0
  let skipped = 0
  let valueSum = 0
  let valueCount = 0
  for (let i = 0; i < days; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = formatLocalYmd(d)
    if (habitScheduledOnDate(habit, key)) planned++
    const checkIn = checkInForDay(habit, key)
    if (checkIn?.status === 'skipped') skipped++
    if (habitDayIsDone(habit, key)) done++
    if (checkIn?.status === 'done' && checkIn.value != null && checkIn.value > 0) {
      valueSum += checkIn.value
      valueCount++
    }
  }
  planned = expectedHabitCountInWindow(habit, days, planned)
  const denominator = Math.max(1, planned - skipped)
  return {
    days,
    done,
    planned,
    skipped,
    pct: Math.round((done / denominator) * 100),
    avgValue: valueCount ? valueSum / valueCount : null,
  }
}

export function computeHabitTrend(habit: HabitItem, days: number): number {
  const current = computeHabitWindowStats(habit, days).pct
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  let planned = 0
  let done = 0
  let skipped = 0
  for (let i = days; i < days * 2; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = formatLocalYmd(d)
    if (habitScheduledOnDate(habit, key)) planned++
    const checkIn = checkInForDay(habit, key)
    if (checkIn?.status === 'skipped') skipped++
    if (habitDayIsDone(habit, key)) done++
  }
  planned = expectedHabitCountInWindow(habit, days, planned)
  const previous = Math.round((done / Math.max(1, planned - skipped)) * 100)
  return current - previous
}

export type HabitCalendarCell =
  | { kind: 'blank'; key: string }
  | { kind: 'day'; date: string; day: number; pct: number; status: HabitCheckInStatus | 'empty' }

export function buildHabitMonthOptions(habit: HabitItem): { key: string; label: string }[] {
  const start = getHabitHistoryStart(habit)
  const end = new Date()
  const out: { key: string; label: string }[] = []
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1)
  const endMonth = new Date(end.getFullYear(), end.getMonth(), 1)
  while (cursor <= endMonth) {
    const key = formatMonthKey(cursor)
    out.push({ key, label: formatMonthLabel(key) })
    cursor.setMonth(cursor.getMonth() + 1)
  }
  return out.reverse()
}

export function buildHabitMonthCalendar(habit: HabitItem, monthKey: string): HabitCalendarCell[] {
  const month = parseMonthKey(monthKey)
  const y = month.getFullYear()
  const mon = month.getMonth()
  const firstDay = new Date(y, mon, 1)
  const leadingBlanks = (firstDay.getDay() + 6) % 7
  const days: HabitCalendarCell[] = Array.from({ length: leadingBlanks }, (_, i) => ({
    kind: 'blank',
    key: `blank-${i}`,
  }))
  for (let day = 1; day <= 31; day++) {
    const d = new Date(y, mon, day)
    if (d.getMonth() !== mon) break
    const date = formatLocalYmd(d)
    const checkIn = checkInForDay(habit, date)
    days.push({
      kind: 'day',
      date,
      day,
      pct: checkIn?.status === 'done' ? checkInFillPercent(habit, checkIn.value) : 0,
      status: checkIn?.status ?? 'empty',
    })
  }
  return days
}

export function computeHabitMonthSummary(habit: HabitItem, monthKey: string) {
  const month = parseMonthKey(monthKey)
  const y = month.getFullYear()
  const mon = month.getMonth()
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  let calendarDays = 0
  let planned = 0
  let done = 0
  let missed = 0
  let skipped = 0

  for (let day = 1; day <= 31; day++) {
    const d = new Date(y, mon, day)
    if (d.getMonth() !== mon) break
    if (d > today) break
    calendarDays++
    const key = formatLocalYmd(d)
    if (habitScheduledOnDate(habit, key)) planned++
    const checkIn = checkInForDay(habit, key)
    if (checkIn?.status === 'missed') missed++
    if (checkIn?.status === 'skipped') skipped++
    if (habitDayIsDone(habit, key)) done++
  }

  const expected = expectedHabitCountInWindow(habit, Math.max(1, calendarDays), planned)
  const effectiveExpected = Math.max(1, expected - skipped)
  return {
    done,
    missed,
    skipped,
    expected,
    pct: Math.round((done / effectiveExpected) * 100),
  }
}

export function buildHabitSchedulePayload(
  type: HabitScheduleType,
  days: number[],
  weeklyRaw: string,
  monthlyRaw: string
) {
  return {
    scheduleType: type,
    scheduleDays: type === 'weekdays' ? days : [],
    weeklyTarget:
      type === 'weekly' ? Math.max(1, Math.round(parseGoalNumber(weeklyRaw) || 1)) : null,
    monthlyTarget:
      type === 'monthly' ? Math.max(1, Math.round(parseGoalNumber(monthlyRaw) || 1)) : null,
  }
}

/** Fill of a completed day: yes/no habits are always full, measurable ones follow the value. */
export function checkInFillPercent(habit: HabitItem, value: number | null | undefined): number {
  return isMeasurableHabit(habit) ? dayFillPercent(habit, value) : 100
}

export function habitAccentHex(habit: HabitItem, stored: Record<string, string>): string {
  return (
    habit.color ||
    resolveHabitAccentHex(stored, habit.id, defaultHabitAccentId(`${habit.id}-${habit.name}`))
  )
}

/** The last `n` days, oldest first, ending on `today`. */
export function lastDays(n: number, today = todayYmd()): string[] {
  return Array.from({ length: n }, (_, i) => shiftYmd(today, i - n + 1))
}

/** Days that neither extend nor break a streak: excused, or outside the weekday plan. */
function isNeutralStreakDay(habit: HabitItem, date: string): boolean {
  return checkInForDay(habit, date)?.status === 'skipped' || !habitScheduledOnDate(habit, date)
}

/** Current streak. An open today does not break it — the day is not over yet. */
export function getCurrentStreak(habit: HabitItem, today = todayYmd()): number {
  const start = formatLocalYmd(getHabitHistoryStart(habit))
  let streak = 0
  for (let date = today; date >= start; date = shiftYmd(date, -1)) {
    if (habitDayIsDone(habit, date)) streak++
    else if (isNeutralStreakDay(habit, date)) continue
    else if (date === today && checkInForDay(habit, date)?.status !== 'missed') continue
    else break
  }
  return streak
}

/** Longest streak in history, by the same rules as the current one. */
export function getLongestStreak(habit: HabitItem, today = todayYmd()): number {
  let best = 0
  let current = 0
  for (let date = formatLocalYmd(getHabitHistoryStart(habit)); date <= today; date = shiftYmd(date, 1)) {
    if (habitDayIsDone(habit, date)) best = Math.max(best, ++current)
    else if (!isNeutralStreakDay(habit, date)) current = 0
  }
  return best
}

/** Progress in the current week (from Monday) or month; null for day-based schedules. */
export function getPeriodProgress(
  habit: HabitItem,
  today = todayYmd()
): { period: 'week' | 'month'; done: number; target: number } | null {
  if (habit.scheduleType !== 'weekly' && habit.scheduleType !== 'monthly') return null
  const weekly = habit.scheduleType === 'weekly'
  const start = weekly
    ? shiftYmd(today, -((parseLocalYmd(today).getDay() + 6) % 7))
    : `${today.slice(0, 7)}-01`
  let done = 0
  for (let date = start; date <= today; date = shiftYmd(date, 1)) {
    if (habitDayIsDone(habit, date)) done++
  }
  return {
    period: weekly ? 'week' : 'month',
    done,
    target: (weekly ? habit.weeklyTarget : habit.monthlyTarget) ?? 1,
  }
}

/** Whether the habit belongs to today's list. One completed today stays on it. */
export function isHabitDueToday(habit: HabitItem, today = todayYmd()): boolean {
  if (habit.archivedAt) return false
  if (habitDayIsDone(habit, today)) return true
  const progress = getPeriodProgress(habit, today)
  if (progress) return progress.done < progress.target
  return habitScheduledOnDate(habit, today)
}

/** Today's tally; excused habits are left out. */
export function summarizeHabitsToday(
  habits: HabitItem[],
  today = todayYmd()
): { done: number; total: number } {
  const due = habits.filter(
    (h) => isHabitDueToday(h, today) && checkInForDay(h, today)?.status !== 'skipped'
  )
  return { done: due.filter((h) => habitDayIsDone(h, today)).length, total: due.length }
}
