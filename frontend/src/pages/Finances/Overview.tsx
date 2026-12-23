import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { FinanceRow, financeCardClass, financeListClass } from '../../components/finance/FinanceRow'
import { FinanceToolbar } from '../../components/finance/FinanceToolbar'
import { MonthCategories, MonthSummary } from '../../components/finance/MonthSummary'
import { MonthPicker } from '../../components/finance/PeriodPicker'
import { daysUntil, moneyTexts, shortDate, transactionAmount } from '../../components/finance/transactionText'
import { SectionTitle } from '../../components/SectionTitle'
import { FinancePageSkeleton } from '../../components/skeletons'
import { useFinanceCategories } from '../../context/FinanceCategoriesContext'
import { useMonth } from '../../context/MonthContext'
import { useFinanceData } from '../../hooks/useFinanceData'
import { buildMonthTransactions } from '../../hooks/useTransactionsList'
import { upcomingPayments } from '../../lib/financeSummary'
import { todayYmd } from '../../lib/localDate'

const LIST_LIMIT = 5

export function Overview() {
  const { t } = useTranslation('finances')
  const { lists, loading } = useFinanceData()
  const { getColor, getLabel } = useFinanceCategories()
  const monthCtx = useMonth()
  const month = monthCtx?.selectedMonth ?? new Date().getMonth()
  const year = monthCtx?.selectedYear ?? new Date().getFullYear()
  const today = todayYmd()

  const recent = useMemo(
    () => buildMonthTransactions(lists, month, year).filter((tx) => tx.date <= today).slice(0, LIST_LIMIT),
    [lists, month, year, today]
  )
  const upcoming = useMemo(() => upcomingPayments(lists.scheduled, today).slice(0, LIST_LIMIT), [lists, today])

  if (loading) return <FinancePageSkeleton />

  return (
    <div className="space-y-6">
      <FinanceToolbar>
        <MonthPicker />
      </FinanceToolbar>

      <MonthSummary lists={lists} month={month} year={year} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section>
          <SectionTitle to="/finances/analytics" linkLabel={t('layout.navAnalytics')}>
            {t('overview.categories')}
          </SectionTitle>
          <MonthCategories lists={lists} month={month} year={year} />
        </section>

        <section>
          <SectionTitle to="/finances/recurring" linkLabel={t('layout.navRecurring')}>
            {t('overview.upcoming')}
          </SectionTitle>
          {upcoming.length > 0 ? (
            <ul className={financeListClass}>
              {upcoming.map(({ cost, date }) => {
                const money = moneyTexts(cost)
                return (
                  <FinanceRow
                    key={cost.id}
                    marker={getColor(cost.category)}
                    title={cost.name}
                    meta={[shortDate(date), daysUntil(date, t)]}
                    amount={money.main}
                    amountNote={money.pln}
                  />
                )
              })}
            </ul>
          ) : (
            <p className={`${financeCardClass} text-(--text-muted)`}>{t('overview.noUpcoming')}</p>
          )}
        </section>
      </div>

      <section>
        <SectionTitle to="/finances/transactions" linkLabel={t('overview.allTransactions')}>
          {t('overview.recent')}
        </SectionTitle>
        {recent.length > 0 ? (
          <ul className={financeListClass}>
            {recent.map((tx) => (
              <FinanceRow
                key={`${tx.type}:${tx.id}`}
                marker={getColor(tx.category)}
                title={tx.name}
                meta={[shortDate(tx.date), tx.category && getLabel(tx.category)]}
                {...transactionAmount(tx)}
              />
            ))}
          </ul>
        ) : (
          <p className={`${financeCardClass} text-(--text-muted)`}>{t('transactions.empty')}</p>
        )}
      </section>
    </div>
  )
}
