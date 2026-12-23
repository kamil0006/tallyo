import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useFinanceCategories } from '../../context/FinanceCategoriesContext'
import type { FinanceData } from '../../hooks/useFinanceData'
import { buildTransactionsDrilldownSearch } from '../../lib/buildDrilldownSearch'
import { formatPln } from '../../lib/currency'
import { plannedAfter, previousMonth, sumByCategory, summarize } from '../../lib/financeSummary'
import { todayYmd } from '../../lib/localDate'
import { BreakdownBars } from './BreakdownBars'
import { financeCardClass } from './FinanceRow'

const CATEGORY_LIMIT = 5

type MonthProps = { lists: FinanceData; month: number; year: number }

/** What is left of the month, its income and expenses. */
export function MonthSummary({ lists, month, year }: MonthProps) {
  const { t } = useTranslation('finances')
  const today = todayYmd()
  const current = useMemo(() => summarize(lists, [{ month, year }]), [lists, month, year])
  const previous = useMemo(() => summarize(lists, [previousMonth({ month, year })]), [lists, month, year])

  const now = new Date()
  const isCurrentMonth = month === now.getMonth() && year === now.getFullYear()
  const planned = isCurrentMonth ? plannedAfter(current.expenses, today) : 0
  const daysLeft = new Date(year, month + 1, 0).getDate() - now.getDate() + 1
  const hasPrevious = previous.incomeTotal > 0 || previous.expensesTotal > 0

  const versus = (value: number, before: number) => {
    if (!hasPrevious) return null
    const difference = value - before
    return Math.abs(difference) < 0.005
      ? t('overview.sameAs')
      : t('overview.versus', { change: formatPln(difference, { sign: true }) })
  }

  return (
    <section
      aria-label={t('overview.summary')}
      className="grid divide-(--border) rounded-lg border border-(--border) bg-(--bg-card) max-md:divide-y md:grid-cols-[1.3fr_1fr_1fr] md:divide-x"
    >
      <div className="p-4 sm:p-6">
        <p className="text-(--text-muted)">{t('overview.balance')}</p>
        <p
          className={`mt-1 text-3xl font-semibold tabular-nums sm:text-4xl ${
            current.balance < 0 ? 'text-(--danger)' : 'text-(--text-primary)'
          }`}
        >
          {formatPln(current.balance)}
        </p>
        <p className="mt-2 text-sm text-(--text-muted)">
          {isCurrentMonth && current.balance > 0
            ? t('overview.perDay', { count: daysLeft, amount: formatPln(Math.floor(current.balance / daysLeft)) })
            : versus(current.balance, previous.balance)}
        </p>
      </div>
      <div className="p-4 sm:p-6">
        <p className="text-(--text-muted)">{t('overview.income')}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-(--tx-income)">{formatPln(current.incomeTotal)}</p>
        <p className="mt-2 text-sm text-(--text-muted)">{versus(current.incomeTotal, previous.incomeTotal)}</p>
      </div>
      <div className="p-4 sm:p-6">
        <p className="text-(--text-muted)">{t('overview.expenses')}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-(--tx-expense)">
          {formatPln(current.expensesTotal)}
        </p>
        <p className="mt-2 text-sm text-(--text-muted)">{versus(current.expensesTotal, previous.expensesTotal)}</p>
        {planned > 0 && (
          <p className="mt-0.5 text-sm text-(--text-muted)">{t('overview.planned', { amount: formatPln(planned) })}</p>
        )}
      </div>
    </section>
  )
}

/** Where the month's money went, largest first; each category leads to its transactions. */
export function MonthCategories({ lists, month, year }: MonthProps) {
  const { t } = useTranslation('finances')
  const { getColor, getLabel } = useFinanceCategories()
  const { expenses, expensesTotal } = useMemo(() => summarize(lists, [{ month, year }]), [lists, month, year])

  const byCategory = sumByCategory(expenses)
  // One more row costs as much space as "Other" would.
  const shown = byCategory.length > CATEGORY_LIMIT + 1 ? byCategory.slice(0, CATEGORY_LIMIT) : byCategory
  const other = byCategory.slice(shown.length).reduce((s, c) => s + c.amount, 0)
  const categoryItems = [
    ...shown.map(({ category, amount }) => ({
      key: category || 'none',
      label: category ? getLabel(category) : t('category.none'),
      amount,
      color: getColor(category),
      to: category
        ? `/finances/transactions?${buildTransactionsDrilldownSearch(category, null, month, year)}`
        : undefined,
    })),
    ...(other > 0 ? [{ key: 'other', label: t('overview.otherCategories'), amount: other, color: getColor('') }] : []),
  ]

  return (
    <div className={financeCardClass}>
      {categoryItems.length > 0 ? (
        <BreakdownBars items={categoryItems} total={expensesTotal} />
      ) : (
        <p className="text-(--text-muted)">{t('overview.noExpenses')}</p>
      )}
    </div>
  )
}
