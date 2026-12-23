import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { Pause, Play, Plus, Trash2 } from 'lucide-react'
import {
  FinanceRow,
  financeCardClass,
  financeIconBtnClass,
  financeListClass,
} from '../../components/finance/FinanceRow'
import { RecurringForm } from '../../components/finance/RecurringForm'
import { daysUntil, moneyTexts, shortDate } from '../../components/finance/transactionText'
import { learningChipClass, learningPrimaryBtnClass } from '../../components/learning/learningFormClasses'
import { useUndoDelete } from '../../components/learning/UndoToast'
import { FinancePageSkeleton } from '../../components/skeletons'
import { useFinanceCategories } from '../../context/FinanceCategoriesContext'
import { useFinanceData } from '../../hooks/useFinanceData'
import { useRecurringActions } from '../../hooks/useRecurringActions'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import { formatPln } from '../../lib/currency'
import { nextPaymentDate } from '../../lib/financeSummary'
import type { ScheduledExpenseRow } from '../../lib/financeTypes'
import { todayYmd } from '../../lib/localDate'

type SortBy = 'payment' | 'amount' | 'category'

export function Recurring() {
  const { t } = useTranslation('finances')
  const { lists, loading } = useFinanceData()
  const { getColor, getLabel } = useFinanceCategories()
  const { save, setActive, remove } = useRecurringActions()
  const [form, setForm] = useState<{ editing?: ScheduledExpenseRow } | null>(null)
  const [sortBy, setSortBy] = useState<SortBy>('payment')
  const { pendingId, toast, scheduleDelete } = useUndoDelete<ScheduledExpenseRow>((id) => void remove(id))
  const today = todayYmd()

  const { active, paused } = useMemo(() => {
    // Ended costs live on only in the transaction history.
    const rows = lists.scheduled
      .filter((cost) => !cost.endedAt && cost.id !== pendingId)
      .map((cost) => ({ cost, next: cost.active ? nextPaymentDate(cost, today) : null }))
      .sort((a, b) => {
        const byName = a.cost.name.localeCompare(b.cost.name, 'pl')
        if (sortBy === 'amount') return b.cost.amount - a.cost.amount || byName
        if (sortBy === 'category') return a.cost.category.localeCompare(b.cost.category, 'pl') || byName
        return (a.next ?? '9999').localeCompare(b.next ?? '9999') || byName
      })
    return { active: rows.filter((r) => r.cost.active), paused: rows.filter((r) => !r.cost.active) }
  }, [lists.scheduled, pendingId, sortBy, today])

  if (loading) return <FinancePageSkeleton />

  const monthly = active.reduce((sum, { cost }) => sum + cost.amount, 0)

  const renderRow = ({ cost, next }: { cost: ScheduledExpenseRow; next: string | null }) => {
    const money = moneyTexts(cost)
    const ToggleIcon = cost.active ? Pause : Play
    return (
      <FinanceRow
        key={cost.id}
        marker={getColor(cost.category)}
        title={cost.name}
        meta={[
          next && `${shortDate(next)}, ${daysUntil(next, t)}`,
          cost.category && getLabel(cost.category),
          cost.paymentMethod && t(`payment.${cost.paymentMethod}`),
        ]}
        note={cost.note}
        amount={money.main}
        amountNote={money.pln}
        onOpen={() => setForm({ editing: cost })}
        actions={
          <>
            <button
              type="button"
              onClick={() => void setActive(cost.id, !cost.active)}
              aria-label={t(cost.active ? 'recurring.pauseAria' : 'recurring.resumeAria', { name: cost.name })}
              title={t(cost.active ? 'recurring.pause' : 'recurring.resume')}
              className={financeIconBtnClass}
            >
              <ToggleIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scheduleDelete(cost, capitalizeFirstPl(cost.name))}
              aria-label={t('form.deleteAria', { name: cost.name })}
              title={t('common:delete')}
              className={`${financeIconBtnClass} -ml-1 hover:text-(--danger)`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-(--text-muted)">{t('recurring.monthly')}</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums text-(--text-primary)">{formatPln(monthly)}</p>
          <p className="mt-1 text-sm text-(--text-muted)">{t('recurring.yearly', { amount: formatPln(monthly * 12) })}</p>
        </div>
        <button type="button" onClick={() => setForm({})} className={`${learningPrimaryBtnClass} max-sm:w-full`}>
          <Plus className="h-4 w-4" aria-hidden />
          {t('recurring.add')}
        </button>
      </div>

      {active.length + paused.length === 0 ? (
        <p className={`${financeCardClass} text-(--text-muted)`}>{t('recurring.empty')}</p>
      ) : (
        <>
          {active.length > 0 && (
            <section className="space-y-3">
              <div role="group" aria-label={t('transactions.sort')} className="flex flex-wrap gap-2">
                {(['payment', 'amount', 'category'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={sortBy === key}
                    onClick={() => setSortBy(key)}
                    className={learningChipClass(sortBy === key)}
                  >
                    {t(`recurring.sort.${key}`)}
                  </button>
                ))}
              </div>
              <ul className={financeListClass}>{active.map(renderRow)}</ul>
            </section>
          )}
          {paused.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-(--text-primary)">{t('recurring.paused')}</h2>
              <p className="mb-3 mt-1 text-sm text-(--text-muted)">{t('recurring.pausedHint')}</p>
              <ul className={financeListClass}>{paused.map(renderRow)}</ul>
            </section>
          )}
        </>
      )}

      {form && (
        <RecurringForm
          key={form.editing?.id ?? 'new'}
          editing={form.editing}
          onSubmit={(payload) => save(form.editing?.id ?? null, payload)}
          onClose={() => setForm(null)}
        />
      )}
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
