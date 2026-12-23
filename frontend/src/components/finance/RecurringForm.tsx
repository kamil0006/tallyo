import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { RecurringPayload } from '../../hooks/useRecurringActions'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import {
  CURRENCIES,
  convertToPln,
  fetchExchangeRates,
  formatPln,
  type Currency,
  type ForeignCurrency,
} from '../../lib/currency'
import { EXPENSE_CATEGORY_NONE } from '../../lib/expenseCategoryConstants'
import { amountToInput, parseAmount } from '../../lib/financeSummary'
import type { ScheduledExpenseRow } from '../../lib/financeTypes'
import { todayYmd } from '../../lib/localDate'
import type { PaymentMethod } from '../../lib/paymentMethod'
import { ChoiceField, TextField } from '../learning/LearningFields'
import { LearningModal } from '../learning/LearningModal'
import { CategoryPicker } from './CategoryPicker'
import { FinanceFormFooter, NoteField, PaymentField } from './FinanceFields'
import { useFormSubmit } from './useFormSubmit'

type RecurringFormProps = {
  editing?: ScheduledExpenseRow
  onSubmit: (payload: RecurringPayload) => Promise<void>
  onClose: () => void
}

export function RecurringForm({ editing, onSubmit, onClose }: RecurringFormProps) {
  const { t } = useTranslation('finances')
  const savedCurrency = editing?.currency ?? 'PLN'
  // Costs in a foreign currency are edited in it, not in the converted PLN.
  const savedAmount = editing && (savedCurrency !== 'PLN' ? (editing.originalAmount ?? editing.amount) : editing.amount)

  const [name, setName] = useState(editing?.name ?? '')
  const [amount, setAmount] = useState(savedAmount !== undefined ? amountToInput(savedAmount) : '')
  const [currency, setCurrency] = useState<Currency>(savedCurrency)
  const [day, setDay] = useState(editing ? String(editing.dayOfMonth) : '')
  const [effectiveFrom, setEffectiveFrom] = useState(todayYmd())
  const [payment, setPayment] = useState<PaymentMethod | ''>(editing?.paymentMethod ?? '')
  const [category, setCategory] = useState(editing?.category ?? EXPENSE_CATEGORY_NONE)
  const [note, setNote] = useState(editing?.note ?? '')
  const { error, setError, saving, submit } = useFormSubmit(onClose)

  const [rates, setRates] = useState<Record<ForeignCurrency, number> | null>(null)
  useEffect(() => {
    let active = true
    fetchExchangeRates()
      .then((res) => active && setRates(res.rates))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const value = parseAmount(amount)
  const converted = value !== null && value > 0 ? convertToPln(value, currency, rates) : null
  const amountChanged = !!editing && value !== null && (value !== savedAmount || currency !== savedCurrency)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const dayOfMonth = Number(day)
    if (!name.trim()) return
    if (value === null || value <= 0) return setError(t('form.amountInvalid'))
    if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) return setError(t('recurring.dayInvalid'))
    if (!payment) return setError(t('form.paymentMissing'))
    void submit(() =>
      onSubmit({
        name: capitalizeFirstPl(name),
        amount: value,
        currency,
        convertedAmount: converted,
        category,
        dayOfMonth,
        paymentMethod: payment,
        note: note.trim() || null,
        ...(amountChanged && effectiveFrom ? { amountEffectiveFrom: effectiveFrom } : {}),
      })
    )
  }

  return (
    <LearningModal onClose={onClose} title={editing ? t('recurring.editTitle') : t('recurring.newTitle')}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <TextField label={t('form.name')} value={name} onChange={setName} required autoFocus={!editing} />
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5">
          <TextField
            label={t('recurring.amount')}
            value={amount}
            onChange={setAmount}
            inputMode="decimal"
            required
          />
          <TextField
            label={t('recurring.dayOfMonth')}
            value={day}
            onChange={(v) => setDay(v.replace(/\D/g, '').slice(0, 2))}
            inputMode="numeric"
            placeholder="1–31"
            required
          />
        </div>
        <div>
          <ChoiceField
            label={t('recurring.currency')}
            value={currency}
            onChange={setCurrency}
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
          />
          {currency !== 'PLN' && value !== null && value > 0 && (
            <p className="mt-2 text-sm text-(--text-muted)">
              {converted !== null
                ? t('recurring.converted', { amount: formatPln(converted) })
                : t('recurring.ratesUnavailable')}
            </p>
          )}
        </div>
        {amountChanged && (
          <div>
            <TextField
              label={t('recurring.effectiveFrom')}
              type="date"
              value={effectiveFrom}
              onChange={setEffectiveFrom}
              required
            />
            <p className="mt-2 text-sm text-(--text-muted)">{t('recurring.effectiveFromHint')}</p>
          </div>
        )}
        <PaymentField value={payment} onChange={setPayment} />
        <CategoryPicker value={category} onChange={setCategory} />
        <NoteField value={note} onChange={setNote} />
        <FinanceFormFooter error={error} saving={saving} isEdit={!!editing} onCancel={onClose} />
      </form>
    </LearningModal>
  )
}
