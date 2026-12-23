/** Polish public holidays – returns a map of date (YYYY-MM-DD) -> holiday name (translated via `t`). */

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export type HolidayNameKey =
  | 'newYear'
  | 'epiphany'
  | 'laborDay'
  | 'constitutionDay'
  | 'assumptionOfMary'
  | 'allSaintsDay'
  | 'independenceDay'
  | 'christmasEve'
  | 'christmasDay1'
  | 'christmasDay2'
  | 'easter'
  | 'easterMonday'
  | 'pentecost'
  | 'corpusChristi'

/** Computes the date of Easter – Oudin's algorithm (1940) */
function getEasterDate(year: number): { month: number; day: number } {
  const f = Math.floor
  const G = year % 19
  const C = f(year / 100)
  const H = (C - f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30
  const I = H - f(H / 28) * (1 - f(29 / (H + 1)) * f((21 - G) / 11))
  const J = (year + f(year / 4) + I + 2 - C + f(C / 4)) % 7
  const L = I - J
  const month = 3 + f((L + 40) / 44)
  const day = L + 28 - 31 * f(month / 4)
  return { month, day }
}

/** Returns Polish holidays for a given year as Record<YYYY-MM-DD, name>; `t` translates names via `calendar.holidays.*`. */
export function getPolishHolidays(year: number, t: (key: string) => string): Record<string, string> {
  const result: Record<string, string> = {}
  const name = (key: HolidayNameKey) => t(`holidays.${key}`)

  // Fixed holidays
  const fixed: [number, number, HolidayNameKey][] = [
    [1, 1, 'newYear'],
    [1, 6, 'epiphany'],
    [5, 1, 'laborDay'],
    [5, 3, 'constitutionDay'],
    [8, 15, 'assumptionOfMary'],
    [11, 1, 'allSaintsDay'],
    [11, 11, 'independenceDay'],
    // A public holiday since 2025.
    ...(year >= 2025 ? [[12, 24, 'christmasEve'] as [number, number, HolidayNameKey]] : []),
    [12, 25, 'christmasDay1'],
    [12, 26, 'christmasDay2'],
  ]

  for (const [m, d, key] of fixed) {
    result[`${year}-${pad(m)}-${pad(d)}`] = name(key)
  }

  // Movable holidays (relative to Easter)
  const easter = getEasterDate(year)
  const easterDate = new Date(year, easter.month - 1, easter.day)

  const addDays = (days: number, key: HolidayNameKey) => {
    const d = new Date(easterDate)
    d.setDate(d.getDate() + days)
    const dateKey = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    result[dateKey] = name(key)
  }

  addDays(0, 'easter')
  addDays(1, 'easterMonday')
  addDays(49, 'pentecost')
  addDays(60, 'corpusChristi')

  return result
}
