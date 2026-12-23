import i18n from '../i18n'

/** Dates as YYYY-MM-DD in the user's time zone (toISOString would give the UTC day). */
export function formatLocalYmd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseLocalYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function activeDateLocale(): string {
  return i18n.language === 'pl' ? 'pl-PL' : 'en-US'
}

export function todayYmd(): string {
  return formatLocalYmd(new Date())
}

export function shiftYmd(ymd: string, days: number): string {
  const d = parseLocalYmd(ymd)
  d.setDate(d.getDate() + days)
  return formatLocalYmd(d)
}
