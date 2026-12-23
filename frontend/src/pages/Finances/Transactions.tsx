import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { Search, SlidersHorizontal, Trash2, X } from 'lucide-react'
import {
  FinanceRow,
  financeCardClass,
  financeIconBtnClass,
  financeListClass,
} from '../../components/finance/FinanceRow'
import { FinanceToolbar } from '../../components/finance/FinanceToolbar'
import { MonthPicker } from '../../components/finance/PeriodPicker'
import { TransactionForm } from '../../components/finance/TransactionForm'
import { dayHeading, shortDate, transactionAmount } from '../../components/finance/transactionText'
import { ChoiceField, Field, TextField } from '../../components/learning/LearningFields'
import {
  learningChipClass,
  learningFieldClass,
  learningSecondaryBtnClass,
} from '../../components/learning/learningFormClasses'
import { useUndoDelete } from '../../components/learning/UndoToast'
import { FinancePageSkeleton } from '../../components/skeletons'
import { useAuth } from '../../context/AuthContext'
import { useDemoData } from '../../context/DemoDataContext'
import { useFinanceCategories } from '../../context/FinanceCategoriesContext'
import { useMonth } from '../../context/MonthContext'
import { useFinanceData } from '../../hooks/useFinanceData'
import { useFinanceTransactionSubmit, type TransactionFormData } from '../../hooks/useFinanceTransactionSubmit'
import { useFinanceUsesApi } from '../../hooks/useFinanceUsesApi'
import { useTransactionsList, type Transaction } from '../../hooks/useTransactionsList'
import { expensesApi, incomeApi, scheduledExpensesApi } from '../../lib/api'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import { EXPENSE_CATEGORY_NONE } from '../../lib/expenseCategoryConstants'
import { parseAmount } from '../../lib/financeSummary'
import { invalidateFinanceQueries } from '../../lib/invalidateFinanceQueries'
import type { PaymentMethod } from '../../lib/paymentMethod'
import { matchesSearch } from '../../lib/searchText'

type SortBy = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'
type PaymentFilter = 'all' | PaymentMethod | 'unset'

const keyOf = (tx: Transaction) => `${tx.type}:${tx.id}`

export function Transactions() {
  const { t } = useTranslation('finances')
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const useApi = useFinanceUsesApi()
  const queryClient = useQueryClient()
  const demo = useDemoData()
  const { getColor, getLabel } = useFinanceCategories()
  const monthCtx = useMonth()
  const { lists, loading } = useFinanceData()
  const { submitUpdate } = useFinanceTransactionSubmit()

  const [editing, setEditing] = useState<Transaction | null>(null)
  const [search, setSearch] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [category, setCategory] = useState('all')
  const [payment, setPayment] = useState<PaymentFilter>('all')
  const [amountMin, setAmountMin] = useState('')
  const [amountMax, setAmountMax] = useState('')
  const [sortBy, setSortBy] = useState<SortBy>('date_desc')

  const { filteredTransactions, setFilter, tabFilter, drillCategory, dateRange, clearDrilldown } = useTransactionsList({
    effectiveExpenses: lists.expenses,
    effectiveScheduled: lists.scheduled,
    effectiveIncome: lists.income,
    selectedMonth: monthCtx?.selectedMonth ?? new Date().getMonth(),
    selectedYear: monthCtx?.selectedYear ?? new Date().getFullYear(),
    loading,
    monthCtx,
  })

  const viaApi = async (request: Promise<unknown>) => {
    await request
    await invalidateFinanceQueries(queryClient, userId)
  }

  // The row is gone from the list by the time the delete is final, so it is kept here.
  const deletedRef = useRef<Record<string, Transaction>>({})
  const commitDelete = async (key: string) => {
    const tx = deletedRef.current[key]
    if (!tx) return
    delete deletedRef.current[key]
    if (tx.type === 'income') {
      if (useApi) await viaApi(incomeApi.delete(tx.id))
      else demo?.deleteIncome(tx.id)
    } else if (tx.isScheduled && tx.scheduledId) {
      // Removes only this payment; the recurring cost itself is ended on the Recurring page.
      if (useApi) await viaApi(scheduledExpensesApi.skipOccurrence(tx.scheduledId, tx.date))
      else demo?.skipScheduledOccurrence(tx.scheduledId, tx.date)
    } else if (useApi) await viaApi(expensesApi.delete(tx.id))
    else demo?.deleteExpense(tx.id)
  }
  const { pendingId, toast, scheduleDelete } = useUndoDelete<{ id: string }>((key) => void commitDelete(key))

  const requestDelete = (tx: Transaction) => {
    deletedRef.current[keyOf(tx)] = tx
    scheduleDelete({ id: keyOf(tx) }, capitalizeFirstPl(tx.name))
  }

  const saveEdit = async (tx: Transaction, data: TransactionFormData) => {
    if (!tx.isScheduled || !tx.scheduledId) return submitUpdate(tx.type, tx.id, data)
    // Only this payment changes: it becomes a regular expense and the recurring cost stops generating that date.
    const payload = {
      name: data.name,
      amount: data.amount,
      category: data.category ?? EXPENSE_CATEGORY_NONE,
      date: data.date,
      paymentMethod: data.paymentMethod,
      note: data.note ?? null,
    }
    if (useApi) {
      return viaApi(scheduledExpensesApi.editOccurrence(tx.scheduledId, { ...payload, occurrenceDate: tx.date }))
    }
    demo?.skipScheduledOccurrence(tx.scheduledId, tx.date)
    demo?.addExpense(payload)
  }

  const categories = useMemo(
    () =>
      [...new Set(filteredTransactions.map((tx) => tx.category))].sort((a, b) =>
        a === EXPENSE_CATEGORY_NONE ? -1 : b === EXPENSE_CATEGORY_NONE ? 1 : a.localeCompare(b, 'pl')
      ),
    [filteredTransactions]
  )
  useEffect(() => {
    if (category !== 'all' && !categories.includes(category)) setCategory('all')
  }, [category, categories])

  const visible = useMemo(() => {
    const min = parseAmount(amountMin)
    const max = parseAmount(amountMax)
    return filteredTransactions
      .filter((tx) => {
        const amount = Math.abs(tx.amount)
        return (
          keyOf(tx) !== pendingId &&
          (!search.trim() || matchesSearch(`${tx.name} ${tx.note ?? ''}`, search.trim())) &&
          (category === 'all' || tx.category === category) &&
          (payment === 'all' || (payment === 'unset' ? !tx.paymentMethod : tx.paymentMethod === payment)) &&
          (min === null || amount >= min) &&
          (max === null || amount <= max)
        )
      })
      .sort((a, b) => {
        if (sortBy === 'date_asc') return a.date.localeCompare(b.date)
        if (sortBy === 'date_desc') return b.date.localeCompare(a.date)
        const difference = Math.abs(a.amount) - Math.abs(b.amount)
        return sortBy === 'amount_asc' ? difference : -difference
      })
  }, [filteredTransactions, pendingId, search, category, payment, amountMin, amountMax, sortBy])

  if (loading) return <FinancePageSkeleton />

  const activeFilters = [category !== 'all', payment !== 'all', !!amountMin || !!amountMax, sortBy !== 'date_desc']
  const filterCount = activeFilters.filter(Boolean).length
  const clearFilters = () => {
    setCategory('all')
    setPayment('all')
    setAmountMin('')
    setAmountMax('')
    setSortBy('date_desc')
  }

  const byDate = sortBy.startsWith('date')
  const groups: { key: string; title: string | null; rows: Transaction[] }[] = []
  for (const tx of visible) {
    const key = byDate ? tx.date : 'all'
    const last = groups[groups.length - 1]
    if (last?.key === key) last.rows.push(tx)
    else groups.push({ key, title: byDate ? dayHeading(tx.date, t) : null, rows: [tx] })
  }

  const editTitle = (tx: Transaction) =>
    tx.type === 'income'
      ? t('transactions.editIncome')
      : tx.isScheduled
        ? t('transactions.editPayment')
        : t('transactions.editExpense')

  return (
    <div className="space-y-5">
      <FinanceToolbar>
        {dateRange ? (
          <p className="font-medium text-(--text-primary)">
            {shortDate(dateRange.from)} – {shortDate(dateRange.to)}
          </p>
        ) : (
          <MonthPicker />
        )}
      </FinanceToolbar>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 max-sm:basis-full">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--text-muted)"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={t('transactions.search')}
              placeholder={t('transactions.search')}
              className={`${learningFieldClass} min-h-11 pl-9`}
            />
          </div>
          <div role="group" aria-label={t('transactions.type')} className="flex gap-2 max-sm:flex-1">
            {(['all', 'expense', 'income'] as const).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={tabFilter === type}
                disabled={!!drillCategory}
                onClick={() => setFilter(type)}
                className={`${learningChipClass(tabFilter === type)} min-h-11 disabled:opacity-50 max-sm:flex-1 max-sm:px-1`}
              >
                {type === 'all'
                  ? t('transactions.all')
                  : type === 'income'
                    ? t('overview.income')
                    : t('overview.expenses')}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-label={
              filterCount > 0 ? t('transactions.filtersActive', { count: filterCount }) : t('transactions.filters')
            }
            onClick={() => setFiltersOpen((v) => !v)}
            className={`${learningChipClass(filterCount > 0)} flex min-h-11 items-center gap-2`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            <span className="max-sm:hidden">{t('transactions.filters')}</span>
            {filterCount > 0 && <span className="tabular-nums">{filterCount}</span>}
          </button>
        </div>

        {filtersOpen && (
          <div className={`${financeCardClass} space-y-4`}>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="max-sm:col-span-2">
                <Field label={t('category.label')}>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={`${learningFieldClass} min-h-11`}
                  >
                    <option value="all">{t('transactions.allCategories')}</option>
                    {categories.map((c) => (
                      <option key={c || 'none'} value={c}>
                        {c ? getLabel(c) : t('category.none')}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="max-sm:col-span-2">
                <Field label={t('transactions.sort')}>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortBy)}
                    className={`${learningFieldClass} min-h-11`}
                  >
                    <option value="date_desc">{t('transactions.sortDateDesc')}</option>
                    <option value="date_asc">{t('transactions.sortDateAsc')}</option>
                    <option value="amount_desc">{t('transactions.sortAmountDesc')}</option>
                    <option value="amount_asc">{t('transactions.sortAmountAsc')}</option>
                  </select>
                </Field>
              </div>
              <TextField
                label={t('transactions.amountFrom')}
                value={amountMin}
                onChange={setAmountMin}
                inputMode="decimal"
              />
              <TextField
                label={t('transactions.amountTo')}
                value={amountMax}
                onChange={setAmountMax}
                inputMode="decimal"
              />
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <ChoiceField<PaymentFilter>
                label={t('form.payment')}
                value={payment}
                onChange={setPayment}
                options={[
                  { value: 'all', label: t('transactions.anyPayment') },
                  { value: 'card', label: t('payment.card') },
                  { value: 'cash', label: t('payment.cash') },
                  { value: 'unset', label: t('payment.unset') },
                ]}
              />
              {filterCount > 0 && (
                <button type="button" onClick={clearFilters} className={learningSecondaryBtnClass}>
                  {t('transactions.clearFilters')}
                </button>
              )}
            </div>
          </div>
        )}

        {(drillCategory || dateRange) && (
          <button
            type="button"
            onClick={clearDrilldown}
            aria-label={t('transactions.clearDrilldown')}
            className={`${learningChipClass(true)} flex min-h-11 items-center gap-2`}
          >
            {drillCategory ? getLabel(drillCategory) : t('transactions.wholePeriod')}
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      {groups.length === 0 ? (
        <p className={`${financeCardClass} text-(--text-muted)`}>
          {filteredTransactions.length > 0 ? t('transactions.noMatches') : t('transactions.empty')}
        </p>
      ) : (
        groups.map((group) => (
          <section key={group.key}>
            {group.title && (
              <h2 className="mb-2 text-sm font-medium text-(--text-muted) first-letter:uppercase">{group.title}</h2>
            )}
            <ul className={financeListClass}>
              {group.rows.map((tx) => (
                <FinanceRow
                  key={keyOf(tx)}
                  marker={getColor(tx.category)}
                  title={tx.name}
                  meta={[
                    !byDate && shortDate(tx.date),
                    tx.category && getLabel(tx.category),
                    tx.paymentMethod && t(`payment.${tx.paymentMethod}`),
                    tx.isScheduled && t('transactions.recurring'),
                  ]}
                  note={tx.note}
                  {...transactionAmount(tx)}
                  onOpen={() => setEditing(tx)}
                  actions={
                    <button
                      type="button"
                      onClick={() => requestDelete(tx)}
                      aria-label={t('form.deleteAria', { name: tx.name })}
                      title={t('common:delete')}
                      className={`${financeIconBtnClass} hover:text-(--danger)`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  }
                />
              ))}
            </ul>
          </section>
        ))
      )}

      {editing && (
        <TransactionForm
          key={keyOf(editing)}
          type={editing.type}
          title={editTitle(editing)}
          hint={editing.isScheduled ? t('transactions.editPaymentHint') : undefined}
          initial={{ ...editing, amount: Math.abs(editing.amount) }}
          onSubmit={(data) => saveEdit(editing, data)}
          onClose={() => setEditing(null)}
        />
      )}
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
