import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useMonth } from '../../context/MonthContext'
import { useFinanceData } from '../../hooks/useFinanceData'
import { summarize } from '../../lib/financeSummary'
import { activeDateLocale } from '../../lib/localDate'
import { IncomeExpenseChart } from '../finance/FinanceCharts'
import { financeCardClass } from '../finance/FinanceRow'
import { MonthCategories, MonthSummary } from '../finance/MonthSummary'
import { MonthPicker } from '../finance/PeriodPicker'
import { SkeletonCardShell, SkeletonChart } from '../skeletons'

const CHART_MONTHS = 6
const headingClass = 'mb-3 text-base font-medium text-(--text-primary)'

/** The chosen month in short, and the half-year leading up to it. */
export function DashboardFinance() {
  const { t } = useTranslation('dashboard')
  const { lists, loading } = useFinanceData()
  const monthCtx = useMonth()
  const month = monthCtx?.selectedMonth ?? new Date().getMonth()
  const year = monthCtx?.selectedYear ?? new Date().getFullYear()

  const byMonth = useMemo(
    () =>
      Array.from({ length: CHART_MONTHS }, (_, i) => {
        const first = new Date(year, month - CHART_MONTHS + 1 + i, 1)
        const { incomeTotal, expensesTotal } = summarize(lists, [{ month: first.getMonth(), year: first.getFullYear() }])
        const label = first.toLocaleDateString(activeDateLocale(), { month: 'short' })
        return { label, income: incomeTotal, expenses: expensesTotal }
      }),
    [lists, month, year]
  )

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-lg font-semibold text-(--text-primary)">{t('finances')}</h2>
        <Link to="/finances" className="py-2 text-sm text-(--accent) hover:underline sm:order-last">
          {t('financeDetails')}
        </Link>
        <div className="max-sm:w-full sm:ml-auto">
          <MonthPicker />
        </div>
      </div>
      {loading ? (
        <SkeletonCardShell>
          <SkeletonChart />
        </SkeletonCardShell>
      ) : (
        <>
          <MonthSummary lists={lists} month={month} year={year} />
          <div className="grid items-start gap-6 pt-2 lg:grid-cols-2">
            <div>
              <h3 className={headingClass}>{t('lastMonths')}</h3>
              <div className={financeCardClass}>
                {byMonth.some((m) => m.income > 0 || m.expenses > 0) ? (
                  <IncomeExpenseChart data={byMonth} />
                ) : (
                  <p className="text-(--text-muted)">{t('noTransactions')}</p>
                )}
              </div>
            </div>
            <div>
              <h3 className={headingClass}>{t('categories')}</h3>
              <MonthCategories lists={lists} month={month} year={year} />
            </div>
          </div>
        </>
      )}
    </section>
  )
}
