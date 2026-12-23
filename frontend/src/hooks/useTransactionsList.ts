import { useState, useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { mergeExpensesWithScheduled, type MergedExpense, type ScheduledExpenseLike } from '../lib/expensesUtils'
import { useMonth, inMonth } from '../context/MonthContext'
import { EXPENSE_CATEGORY_NONE } from '../lib/expenseCategoryConstants'
import { isSelectableMonth } from '../lib/periodOptions'
import { todayYmd } from '../lib/localDate'
import type { FinanceData } from './useFinanceData'
import type { PaymentMethod } from '../lib/paymentMethod'

export type FilterType = 'all' | 'income' | 'expense'

export interface Transaction {
  id: string
  date: string
  name: string
  category: string
  amount: number
  type: 'income' | 'expense'
  paymentMethod?: PaymentMethod | null
  isScheduled?: boolean
  scheduledId?: string
  currency?: string
  originalAmount?: number | null
  note?: string | null
}

/** A virtual transaction from a recurring expense should appear only on the payment day, not earlier. */
function excludeFutureScheduled(tx: Transaction[]): Transaction[] {
  const today = todayYmd()
  return tx.filter((t) => !(t.isScheduled && t.date > today))
}

export interface UseTransactionsListParams {
  effectiveExpenses: {
    id: string
    name: string
    amount: number
    category: string
    date: string
    paymentMethod?: PaymentMethod | null
    note?: string | null
  }[]
  effectiveScheduled: ScheduledExpenseLike[]
  effectiveIncome: {
    id: string
    source: string
    amount: number
    date: string
    recurring: boolean
    category?: string
    paymentMethod?: PaymentMethod | null
    note?: string | null
  }[]
  selectedMonth: number
  selectedYear: number
  loading: boolean
  monthCtx: ReturnType<typeof useMonth>
}

type Lists = Pick<UseTransactionsListParams, 'effectiveExpenses' | 'effectiveScheduled' | 'effectiveIncome'>

function toTransactions(
  { effectiveExpenses }: Lists,
  merged: MergedExpense[],
  income: Lists['effectiveIncome']
): Transaction[] {
  const byId = new Map(effectiveExpenses.map((e) => [e.id, e]))
  const expenseTx: Transaction[] = merged.map((e) => {
    const raw = byId.get(e.id)
    return {
      id: e.id,
      date: e.date,
      name: e.name,
      category: e.category,
      amount: -e.amount,
      type: 'expense' as const,
      paymentMethod: raw?.paymentMethod ?? e.paymentMethod ?? null,
      isScheduled: e.isScheduled,
      scheduledId: e.scheduledId,
      currency: e.currency,
      originalAmount: e.originalAmount,
      note: raw?.note ?? e.note ?? null,
    }
  })
  const incomeTx: Transaction[] = income.map((i) => ({
    id: i.id,
    date: i.date,
    name: i.source,
    category: i.category ?? EXPENSE_CATEGORY_NONE,
    amount: i.amount,
    type: 'income' as const,
    paymentMethod: i.paymentMethod ?? null,
    note: i.note,
  }))
  return [...excludeFutureScheduled(expenseTx), ...incomeTx].sort((a, b) => b.date.localeCompare(a.date))
}

function transactionsInMonth(lists: Lists, month: number, year: number): Transaction[] {
  const expenses = lists.effectiveExpenses.filter((e) => inMonth(e.date, month, year))
  return toTransactions(
    lists,
    mergeExpensesWithScheduled(expenses, lists.effectiveScheduled, month, year),
    lists.effectiveIncome.filter((i) => inMonth(i.date, month, year))
  )
}

/** Income, expenses and already charged recurring payments of one month, newest first. */
export function buildMonthTransactions(lists: FinanceData, month: number, year: number): Transaction[] {
  return transactionsInMonth(
    { effectiveExpenses: lists.expenses, effectiveScheduled: lists.scheduled, effectiveIncome: lists.income },
    month,
    year
  )
}

function transactionsInRange(lists: Lists, from: string, to: string): Transaction[] {
  const [fromYear, fromMonth] = from.split('-').map(Number)
  const [toYear, toMonth] = to.split('-').map(Number)
  const merged: MergedExpense[] = []
  for (let i = fromYear * 12 + fromMonth - 1; i <= toYear * 12 + toMonth - 1; i++) {
    const month = i % 12
    const year = Math.floor(i / 12)
    const expenses = lists.effectiveExpenses.filter((e) => inMonth(e.date, month, year))
    merged.push(...mergeExpensesWithScheduled(expenses, lists.effectiveScheduled, month, year))
  }
  const inRange = (row: { date: string }) => row.date >= from && row.date <= to
  return toTransactions(lists, merged.filter(inRange), lists.effectiveIncome.filter(inRange))
}

/** Parsed query: date range and/or drill category come from URL, not duplicated in React state. */
function parseTransactionSearchParams(searchParams: URLSearchParams) {
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const catRaw = searchParams.get('category')
  const m = searchParams.get('month')
  const y = searchParams.get('year')
  const category = catRaw ? decodeURIComponent(catRaw) : null

  if (from && to) {
    return {
      dateRange: { from, to } as { from: string; to: string },
      drillCategory: category,
      monthFromUrl: null as { month: number; year: number } | null,
    }
  }
  if (m !== null && y !== null) {
    return {
      dateRange: null,
      drillCategory: category,
      monthFromUrl: { month: Number(m), year: Number(y) },
    }
  }
  return {
    dateRange: null,
    drillCategory: null,
    monthFromUrl: null,
  }
}

export function useTransactionsList(params: UseTransactionsListParams) {
  const {
    effectiveExpenses,
    effectiveScheduled,
    effectiveIncome,
    selectedMonth,
    selectedYear,
    loading,
    monthCtx,
  } = params

  const [searchParams, setSearchParams] = useSearchParams()
  const [filter, setFilter] = useState<FilterType>('all')
  const wasLoadingRef = useRef(loading)

  const { dateRange, drillCategory, monthFromUrl } = useMemo(
    () => parseTransactionSearchParams(searchParams),
    [searchParams]
  )

  const monthFromUrlKey = monthFromUrl ? `${monthFromUrl.month}-${monthFromUrl.year}` : ''

  // Only when the address changes — otherwise the month picker would be overruled by it.
  const setSelectedMonth = monthCtx?.setSelectedMonth
  const setSelectedYear = monthCtx?.setSelectedYear
  useEffect(() => {
    if (!monthFromUrlKey) return
    const [month, year] = monthFromUrlKey.split('-').map(Number)
    if (!isSelectableMonth(month, year)) return
    setSelectedMonth?.(month)
    setSelectedYear?.(year)
  }, [setSelectedMonth, setSelectedYear, monthFromUrlKey])

  const transactions = useMemo((): Transaction[] => {
    const lists = { effectiveExpenses, effectiveScheduled, effectiveIncome }
    return dateRange
      ? transactionsInRange(lists, dateRange.from, dateRange.to)
      : transactionsInMonth(lists, selectedMonth, selectedYear)
  }, [effectiveExpenses, effectiveScheduled, effectiveIncome, selectedMonth, selectedYear, dateRange])

  const typeFilter: FilterType = drillCategory ? 'expense' : filter

  const filteredTransactions = useMemo(() => {
    let list = transactions
    if (drillCategory) {
      list = list.filter((t) => t.category === drillCategory)
    }
    if (typeFilter === 'income') return list.filter((t) => t.type === 'income')
    if (typeFilter === 'expense') return list.filter((t) => t.type === 'expense')
    return list
  }, [transactions, typeFilter, drillCategory])

  useEffect(() => {
    if (!searchParams.get('category')) setFilter('all')
  }, [selectedMonth, selectedYear, searchParams])

  useEffect(() => {
    if (wasLoadingRef.current && !loading && !searchParams.get('category')) {
      setFilter('all')
    }
    wasLoadingRef.current = loading
  }, [loading, searchParams])

  const clearDrilldown = () => {
    setSearchParams({})
    setFilter('all')
  }

  /** Which tab should look selected (drill z URL wymusza „Wydatki”). */
  const tabFilter: FilterType = drillCategory ? 'expense' : filter

  return {
    transactions,
    filteredTransactions,
    filter,
    setFilter,
    tabFilter,
    typeFilter,
    drillCategory,
    dateRange,
    clearDrilldown,
  }
}
