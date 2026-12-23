import {
  mergeExpensesWithScheduled,
  type ExpenseLike,
  type MergedExpense,
  type ScheduledExpenseLike,
} from './expensesUtils'
import { parseLocalYmd } from './localDate'

export type YearMonth = { month: number; year: number }

type IncomeLike = { date: string; amount: number }

export type FinanceLists<I extends IncomeLike = IncomeLike> = {
  expenses: ExpenseLike[]
  scheduled: ScheduledExpenseLike[]
  income: I[]
}

const pad = (n: number) => String(n).padStart(2, '0')
const sum = (rows: { amount: number }[]) => rows.reduce((total, row) => total + row.amount, 0)

function isInMonth(date: string, { month, year }: YearMonth): boolean {
  return date.startsWith(`${year}-${pad(month + 1)}`)
}

export function previousMonth({ month, year }: YearMonth): YearMonth {
  return month === 0 ? { month: 11, year: year - 1 } : { month: month - 1, year }
}

/** Everything spent and earned in the given months, including payments of recurring costs. */
export function summarize<I extends IncomeLike>(lists: FinanceLists<I>, months: YearMonth[]) {
  const expenses: MergedExpense[] = months.flatMap((m) =>
    mergeExpensesWithScheduled(
      lists.expenses.filter((e) => isInMonth(e.date, m)),
      lists.scheduled,
      m.month,
      m.year
    )
  )
  const income = lists.income.filter((i) => months.some((m) => isInMonth(i.date, m)))
  const expensesTotal = sum(expenses)
  const incomeTotal = sum(income)
  return { expenses, income, expensesTotal, incomeTotal, balance: incomeTotal - expensesTotal }
}

/** Expenses of the summarized months with a date still ahead, e.g. recurring payments. */
export function plannedAfter(expenses: MergedExpense[], today: string): number {
  return sum(expenses.filter((e) => e.date > today))
}

/** Largest first. */
export function sumByCategory(expenses: MergedExpense[]): { category: string; amount: number }[] {
  const totals = new Map<string, number>()
  for (const e of expenses) totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount)
  return [...totals].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount)
}

/** Expenses with the same name added together, largest first. */
export function topExpenses(expenses: MergedExpense[], limit: number): { name: string; amount: number }[] {
  const totals = new Map<string, { name: string; amount: number }>()
  for (const e of expenses) {
    const name = e.name.trim()
    const row = totals.get(name.toLowerCase()) ?? { name, amount: 0 }
    row.amount += e.amount
    totals.set(name.toLowerCase(), row)
  }
  return [...totals.values()].sort((a, b) => b.amount - a.amount).slice(0, limit)
}

/** Totals for Monday to Sunday. */
export function weekdayTotals(expenses: MergedExpense[]): number[] {
  const totals = Array<number>(7).fill(0)
  for (const e of expenses) totals[(parseLocalYmd(e.date).getDay() + 6) % 7] += e.amount
  return totals
}

/** Spending from the start of the month up to each day; index 0 is the 1st. */
export function cumulativeByDay(expenses: MergedExpense[], days: number): number[] {
  const perDay = Array<number>(days).fill(0)
  for (const e of expenses) {
    const day = Number(e.date.slice(8, 10))
    if (day <= days) perDay[day - 1] += e.amount
  }
  let running = 0
  return perDay.map((amount) => (running += amount))
}

/** The next day (YYYY-MM-DD, today included) this recurring cost will be charged. */
export function nextPaymentDate(cost: ScheduledExpenseLike, today: string): string | null {
  const [year, month] = today.split('-').map(Number)
  for (let i = 0; i < 24; i++) {
    const first = new Date(year, month - 1 + i, 1)
    const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    const date = `${first.getFullYear()}-${pad(first.getMonth() + 1)}-${pad(Math.min(cost.dayOfMonth, lastDay))}`
    if (date < today) continue
    if (cost.pausedUntil && cost.pausedUntil.slice(0, 10) >= date) continue
    if (cost.skippedDates?.includes(date)) continue
    if (cost.endedAt && date > cost.endedAt.slice(0, 10)) return null
    return date
  }
  return null
}

/** Active recurring costs with their next payment, soonest first. */
export function upcomingPayments<S extends ScheduledExpenseLike>(
  scheduled: S[],
  today: string
): { cost: S; date: string }[] {
  return scheduled
    .filter((cost) => cost.active && !cost.endedAt)
    .flatMap((cost) => {
      const date = nextPaymentDate(cost, today)
      return date ? [{ cost, date }] : []
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.cost.name.localeCompare(b.cost.name, 'pl'))
}

/** Reads "1 234,50" as well as "1234.5"; null when it is not a number. */
export function parseAmount(text: string): number | null {
  const normalized = text.replace(/\s/g, '').replace('−', '-').replace(',', '.')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(normalized)) return null
  return Math.round(Number(normalized) * 100) / 100
}

/** An amount as it appears in a form field. */
export function amountToInput(value: number): string {
  return String(Math.round(value * 100) / 100).replace('.', ',')
}
