import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BreakdownBars } from '../../components/finance/BreakdownBars'
import { IncomeExpenseChart, SpendingPaceChart, WeekdayChart } from '../../components/finance/FinanceCharts'
import { financeCardClass } from '../../components/finance/FinanceRow'
import { PeriodPicker } from '../../components/finance/PeriodPicker'
import { FinancePageSkeleton } from '../../components/skeletons'
import { getMonthsInQuarter, useChartPeriod, type ChartPeriod } from '../../context/ChartPeriodContext'
import { useFinanceCategories } from '../../context/FinanceCategoriesContext'
import { useFinanceData } from '../../hooks/useFinanceData'
import { buildTransactionsDrilldownSearch } from '../../lib/buildDrilldownSearch'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import { formatPln, formatShare } from '../../lib/currency'
import {
  cumulativeByDay,
  previousMonth,
  sumByCategory,
  summarize,
  topExpenses,
  weekdayTotals,
  type YearMonth,
} from '../../lib/financeSummary'
import { activeDateLocale, todayYmd } from '../../lib/localDate'

const TOP_LIMIT = 10

/** Months of the period that have already started. */
function monthsOf(period: ChartPeriod, now: Date): YearMonth[] {
  const months =
    period.type === 'month'
      ? [{ month: period.month, year: period.year }]
      : period.type === 'quarter'
        ? getMonthsInQuarter(period.quarter, period.year)
        : Array.from({ length: 12 }, (_, month) => ({ month, year: period.year }))
  return months.filter((m) => m.year * 12 + m.month <= now.getFullYear() * 12 + now.getMonth())
}

const daysIn = ({ month, year }: YearMonth) => new Date(year, month + 1, 0).getDate()

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={financeCardClass}>
      <h2 className="mb-4 text-lg font-semibold text-(--text-primary)">{title}</h2>
      {children}
    </section>
  )
}

export function Analytics() {
  const { t } = useTranslation('finances')
  const { lists, loading } = useFinanceData()
  const { getColor, getLabel } = useFinanceCategories()
  const chartPeriod = useChartPeriod()
  const today = todayYmd()

  const period = useMemo<ChartPeriod>(() => {
    const now = new Date()
    return chartPeriod?.period ?? { type: 'month', month: now.getMonth(), year: now.getFullYear() }
  }, [chartPeriod?.period])
  const months = useMemo(() => monthsOf(period, new Date()), [period])
  const summary = useMemo(() => summarize(lists, months), [lists, months])

  const byMonth = useMemo(
    () =>
      period.type === 'month'
        ? []
        : months.map((m) => {
            const { incomeTotal, expensesTotal } = summarize(lists, [m])
            const label = new Date(m.year, m.month, 1).toLocaleDateString(activeDateLocale(), { month: 'short' })
            return { label, income: incomeTotal, expenses: expensesTotal }
          }),
    [lists, months, period.type]
  )

  const pace = useMemo(() => {
    if (period.type !== 'month') return null
    const current = { month: period.month, year: period.year }
    const before = previousMonth(current)
    const currentDays = cumulativeByDay(summarize(lists, [current]).expenses, daysIn(current))
    const beforeDays = cumulativeByDay(summarize(lists, [before]).expenses, daysIn(before))
    // The running month is drawn up to today; the rest has not happened yet.
    const isRunning = today.startsWith(`${current.year}-${String(current.month + 1).padStart(2, '0')}`)
    const lastDay = isRunning ? Number(today.slice(8)) : currentDays.length
    const name = ({ month, year }: YearMonth) =>
      new Date(year, month, 1).toLocaleDateString(activeDateLocale(), { month: 'long' })
    return {
      currentLabel: name(current),
      previousLabel: beforeDays.some((v) => v > 0) ? name(before) : null,
      data: Array.from({ length: Math.max(currentDays.length, beforeDays.length) }, (_, i) => ({
        day: i + 1,
        current: i < lastDay ? (currentDays[i] ?? null) : null,
        previous: beforeDays[i] ?? null,
      })),
    }
  }, [lists, period, today])

  if (loading) return <FinancePageSkeleton />

  const { expenses, incomeTotal, expensesTotal, balance } = summary
  const recurringTotal = expenses.filter((e) => e.isScheduled).reduce((s, e) => s + e.amount, 0)
  const share = (amount: number) => formatShare(amount / incomeTotal)

  const figures: { label: string; value: number; note?: string | false }[] = [
    { label: t('overview.income'), value: incomeTotal },
    { label: t('overview.expenses'), value: expensesTotal },
    {
      label: t('overview.balance'),
      value: balance,
      note: incomeTotal > 0 && balance > 0 && t('analytics.shareOfIncome', { pct: share(balance) }),
    },
    {
      label: t('layout.navRecurring'),
      value: recurringTotal,
      note: incomeTotal > 0 && recurringTotal > 0 && t('analytics.shareOfIncome', { pct: share(recurringTotal) }),
    },
  ]

  const categoryItems = sumByCategory(expenses).map(({ category, amount }) => ({
    key: category || 'none',
    label: category ? getLabel(category) : t('category.none'),
    amount,
    color: getColor(category),
    to: category
      ? `/finances/transactions?${buildTransactionsDrilldownSearch(category, { period }, months[0].month, period.year)}`
      : undefined,
  }))
  const topItems = topExpenses(expenses, TOP_LIMIT).map((e) => ({ key: e.name, label: capitalizeFirstPl(e.name), amount: e.amount }))
  const paymentItems = (['card', 'cash', 'unset'] as const)
    .map((method) => ({
      key: method,
      label: t(`payment.${method}`),
      amount: expenses
        .filter((e) => (e.paymentMethod ?? 'unset') === method)
        .reduce((s, e) => s + e.amount, 0),
    }))
    .filter((item) => item.amount > 0)

  return (
    <div className="space-y-6">
      <PeriodPicker />

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-(--border) bg-(--border) lg:grid-cols-4">
        {figures.map(({ label, value, note }) => (
          <div key={label} className="bg-(--bg-card) p-4 sm:p-5">
            <dt className="text-sm text-(--text-muted)">{label}</dt>
            <dd
              className={`mt-1 text-xl font-semibold tabular-nums sm:text-2xl ${value < 0 ? 'text-(--danger)' : 'text-(--text-primary)'}`}
            >
              {formatPln(value)}
            </dd>
            {note && <dd className="mt-1 text-sm text-(--text-muted)">{note}</dd>}
          </div>
        ))}
      </dl>

      {pace ? (
        <Panel title={t('analytics.pace')}>
          <SpendingPaceChart {...pace} />
        </Panel>
      ) : (
        <Panel title={t('analytics.byMonth')}>
          <IncomeExpenseChart data={byMonth} />
        </Panel>
      )}

      {expenses.length === 0 ? (
        <p className={`${financeCardClass} text-(--text-muted)`}>{t('analytics.noExpenses')}</p>
      ) : (
        // Two independent columns, so a long list does not leave a gap next to it.
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <Panel title={t('analytics.categories')}>
              <BreakdownBars items={categoryItems} total={expensesTotal} />
            </Panel>
            <Panel title={t('analytics.weekdays')}>
              <WeekdayChart totals={weekdayTotals(expenses)} />
            </Panel>
          </div>
          <div className="space-y-6">
            <Panel title={t('analytics.top')}>
              <BreakdownBars items={topItems} />
            </Panel>
            <Panel title={t('analytics.payments')}>
              <BreakdownBars items={paymentItems} total={expensesTotal} />
            </Panel>
          </div>
        </div>
      )}
    </div>
  )
}
