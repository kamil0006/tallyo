import { useMemo } from 'react'
import {
  DEMO_EXPENSES,
  DEMO_INCOME,
  DEMO_SCHEDULED_EXPENSES,
  useDemoData,
} from '../context/DemoDataContext'
import { firstYearOf } from '../lib/periodOptions'
import type { ExpenseRow, IncomeRow, ScheduledExpenseRow } from '../lib/financeTypes'
import { useFinanceListsQuery } from './useFinanceListsQuery'
import { useFinanceUsesApi } from './useFinanceUsesApi'

export type FinanceData = {
  expenses: ExpenseRow[]
  scheduled: ScheduledExpenseRow[]
  income: IncomeRow[]
}

/** Expenses, recurring costs and income — from the account, or the demo data. */
export function useFinanceData(): { lists: FinanceData; loading: boolean } {
  const useApi = useFinanceUsesApi()
  const demo = useDemoData()
  const query = useFinanceListsQuery()

  const expenses = useApi ? query.expenses : (demo?.expenses ?? DEMO_EXPENSES)
  const scheduled = useApi ? query.scheduledExpenses : (demo?.scheduledExpenses ?? DEMO_SCHEDULED_EXPENSES)
  const income = useApi ? query.income : (demo?.income ?? DEMO_INCOME)

  const lists = useMemo(() => ({ expenses, scheduled, income }), [expenses, scheduled, income])
  return { lists, loading: useApi && query.isLoading }
}

/** Year of the oldest expense, income or recurring cost. */
export function useFinanceFirstYear(): number {
  const { lists } = useFinanceData()
  return useMemo(
    () =>
      firstYearOf([
        ...lists.expenses.map((e) => e.date),
        ...lists.income.map((i) => i.date),
        ...lists.scheduled.map((s) => s.createdAt),
      ]),
    [lists]
  )
}
