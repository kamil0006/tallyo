import { useTranslation } from 'react-i18next'
import { PAYMENT_METHODS, type PaymentMethod } from '../../lib/paymentMethod'
import { ChoiceField, Field, FormActions } from '../learning/LearningFields'
import { learningFieldClass } from '../learning/learningFormClasses'

export function PaymentField({
  value,
  onChange,
}: {
  value: PaymentMethod | ''
  onChange: (value: PaymentMethod) => void
}) {
  const { t } = useTranslation('finances')
  return (
    <ChoiceField<PaymentMethod | ''>
      label={t('form.payment')}
      value={value}
      onChange={(v) => v && onChange(v)}
      options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`payment.${m}`) }))}
    />
  )
}

export function NoteField({
  label,
  value,
  onChange,
  maxLength = 2000,
}: {
  label?: string
  value: string
  onChange: (value: string) => void
  maxLength?: number
}) {
  const { t } = useTranslation('finances')
  return (
    <Field label={label ?? t('form.note')}>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        maxLength={maxLength}
        className={`${learningFieldClass} resize-y`}
      />
    </Field>
  )
}

/** The message about what went wrong, right above the buttons. */
export function FinanceFormFooter({
  error,
  saving,
  isEdit,
  onCancel,
}: {
  error: string | null
  saving: boolean
  isEdit: boolean
  onCancel: () => void
}) {
  const { t } = useTranslation('finances')
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-(--danger)">
          {error}
        </p>
      )}
      <FormActions
        submitLabel={isEdit ? t('form.saveChanges') : t('form.add')}
        disabled={saving}
        onCancel={onCancel}
      />
    </>
  )
}
