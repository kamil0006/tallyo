import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TransactionFormData } from '../../hooks/useFinanceTransactionSubmit'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import { EXPENSE_CATEGORY_NONE } from '../../lib/expenseCategoryConstants'
import { amountToInput, parseAmount } from '../../lib/financeSummary'
import { todayYmd } from '../../lib/localDate'
import type { PaymentMethod } from '../../lib/paymentMethod'
import { TextField } from '../learning/LearningFields'
import { LearningModal } from '../learning/LearningModal'
import { CategoryPicker } from './CategoryPicker'
import { FinanceFormFooter, NoteField, PaymentField } from './FinanceFields'
import { useFormSubmit } from './useFormSubmit'

type TransactionFormProps = {
  type: 'income' | 'expense'
  title: string
  /** Shown under the title when saving does something less obvious. */
  hint?: string
  initial?: {
    name: string
    amount: number
    category?: string
    date: string
    paymentMethod?: PaymentMethod | null
    note?: string | null
  }
  onSubmit: (data: TransactionFormData) => Promise<void>
  onClose: () => void
}

export function TransactionForm({ type, title, hint, initial, onSubmit, onClose }: TransactionFormProps) {
  const { t } = useTranslation('finances')
  const [name, setName] = useState(initial?.name ?? '')
  const [amount, setAmount] = useState(initial ? amountToInput(initial.amount) : '')
  const [date, setDate] = useState(initial?.date ?? todayYmd())
  const [payment, setPayment] = useState<PaymentMethod | ''>(initial?.paymentMethod ?? '')
  const [category, setCategory] = useState(initial?.category ?? EXPENSE_CATEGORY_NONE)
  const [note, setNote] = useState(initial?.note ?? '')
  const { error, setError, saving, submit } = useFormSubmit(onClose)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const value = parseAmount(amount)
    if (!name.trim() || !date) return
    if (value === null || value <= 0) return setError(t('form.amountInvalid'))
    if (!payment) return setError(t('form.paymentMissing'))
    void submit(() =>
      onSubmit({
        name: capitalizeFirstPl(name),
        amount: value,
        category,
        date,
        paymentMethod: payment,
        note: note.trim() || null,
      })
    )
  }

  return (
    <LearningModal onClose={onClose} title={title}>
      {hint && <p className="-mt-2 mb-4 text-sm text-(--text-muted)">{hint}</p>}
      <form onSubmit={handleSubmit} className="space-y-5">
        <TextField
          label={type === 'income' ? t('form.source') : t('form.name')}
          value={name}
          onChange={setName}
          required
          autoFocus={!initial}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label={t('form.amount')} value={amount} onChange={setAmount} inputMode="decimal" required />
          <TextField label={t('form.date')} type="date" value={date} onChange={setDate} required />
        </div>
        <PaymentField value={payment} onChange={setPayment} />
        <CategoryPicker value={category} onChange={setCategory} />
        <NoteField value={note} onChange={setNote} />
        <FinanceFormFooter error={error} saving={saving} isEdit={!!initial} onCancel={onClose} />
      </form>
    </LearningModal>
  )
}
