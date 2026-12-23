import type { TFunction } from 'i18next'
import type { Transaction } from '../../hooks/useTransactionsList'
import { formatCurrencyAmount, formatPln, type Currency } from '../../lib/currency'
import { activeDateLocale, parseLocalYmd, shiftYmd, todayYmd } from '../../lib/localDate'

/** "Dziś", "Wczoraj" or the full date, for the headings of a list. */
export function dayHeading(date: string, t: TFunction<'finances'>): string {
  const today = todayYmd()
  if (date === today) return t('day.today')
  if (date === shiftYmd(today, -1)) return t('day.yesterday')
  const d = parseLocalYmd(date)
  return d.toLocaleDateString(activeDateLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
  })
}

export function shortDate(date: string): string {
  const d = parseLocalYmd(date)
  return d.toLocaleDateString(activeDateLocale(), {
    day: 'numeric',
    month: 'short',
    ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
  })
}

/** "dziś", "jutro" or "za 5 dni". */
export function daysUntil(date: string, t: TFunction<'finances'>): string {
  const days = Math.round((parseLocalYmd(date).getTime() - parseLocalYmd(todayYmd()).getTime()) / 86_400_000)
  if (days <= 0) return t('day.dueToday')
  return days === 1 ? t('day.dueTomorrow') : t('day.dueIn', { count: days })
}

type Money = { amount: number; currency?: string | null; originalAmount?: number | null }

/** The amount in its own currency; for foreign ones also the value in PLN. */
export function moneyTexts({ amount, currency, originalAmount }: Money): { main: string; pln: string | null } {
  if (currency && currency !== 'PLN' && originalAmount != null) {
    return { main: formatCurrencyAmount(originalAmount, currency as Currency), pln: `≈ ${formatPln(amount)}` }
  }
  return { main: formatPln(amount), pln: null }
}

export function transactionAmount(tx: Transaction): { amount: string; amountNote: string | null; amountClass: string } {
  const { main, pln } = moneyTexts({ ...tx, amount: Math.abs(tx.amount) })
  const income = tx.type === 'income'
  return {
    amount: `${income ? '+' : '−'}${main}`,
    amountNote: pln,
    amountClass: income ? 'text-(--tx-income)' : 'text-(--text-primary)',
  }
}
