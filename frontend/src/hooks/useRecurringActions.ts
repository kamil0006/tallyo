import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { useDemoData } from '../context/DemoDataContext'
import { scheduledExpensesApi } from '../lib/api'
import type { Currency } from '../lib/currency'
import { invalidateFinanceQueries } from '../lib/invalidateFinanceQueries'
import type { PaymentMethod } from '../lib/paymentMethod'
import { useFinanceUsesApi } from './useFinanceUsesApi'

export type RecurringPayload = {
  name: string
  /** In `currency`, exactly as typed. */
  amount: number
  currency: Currency
  /** In PLN. Only demo mode saves it — the server converts on its own. */
  convertedAmount: number | null
  category: string
  dayOfMonth: number
  paymentMethod: PaymentMethod
  note: string | null
  /** Set when the amount changed: first payment date that uses it — earlier payments keep the old one. */
  amountEffectiveFrom?: string
}

export function useRecurringActions() {
  const useApi = useFinanceUsesApi()
  const demo = useDemoData()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const viaApi = async (request: Promise<unknown>) => {
    await request
    await invalidateFinanceQueries(queryClient, user?.id ?? '')
  }

  /** Adds a recurring cost, or changes the one with this id. */
  const save = async (id: string | null, payload: RecurringPayload) => {
    const { convertedAmount, amountEffectiveFrom, ...data } = payload
    if (useApi) {
      return viaApi(
        id
          ? scheduledExpensesApi.update(id, { ...data, ...(amountEffectiveFrom ? { amountEffectiveFrom } : {}) })
          : scheduledExpensesApi.create(data)
      )
    }
    const row = {
      ...data,
      amount: convertedAmount ?? data.amount,
      originalAmount: data.currency === 'PLN' ? null : data.amount,
    }
    if (id) demo?.updateScheduledExpense(id, row, { amountEffectiveFrom })
    else demo?.addScheduledExpense({ ...row, active: true })
  }

  const setActive = async (id: string, active: boolean) => {
    const updates = { active, pausedUntil: null }
    if (useApi) return viaApi(scheduledExpensesApi.update(id, updates))
    demo?.updateScheduledExpense(id, updates)
  }

  const remove = async (id: string) => {
    if (useApi) return viaApi(scheduledExpensesApi.delete(id))
    demo?.deleteScheduledExpense(id)
  }

  return { save, setActive, remove }
}
