import { useState, type ReactNode } from 'react'
import { Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  learningChipClass,
  learningFieldClass,
  learningLabelClass,
  learningPrimaryBtnClass,
  learningSecondaryBtnClass,
} from './learningFormClasses'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={learningLabelClass}>{label}</span>
      {children}
    </label>
  )
}

type TextFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'url' | 'date'
  inputMode?: 'numeric' | 'decimal'
  placeholder?: string
  required?: boolean
  autoFocus?: boolean
}

export function TextField({ label, value, onChange, type = 'text', ...rest }: TextFieldProps) {
  return (
    <Field label={label}>
      <input
        type={type}
        value={value}
        max={type === 'date' ? '9999-12-31' : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={learningFieldClass}
        {...rest}
      />
    </Field>
  )
}

type ChoiceFieldProps<T extends string> = {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: ReactNode }[]
}

export function ChoiceField<T extends string>({ label, value, onChange, options }: ChoiceFieldProps<T>) {
  return (
    <div role="group" aria-label={label}>
      <p className={learningLabelClass}>{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={learningChipClass(value === option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

type CategoryFieldProps = {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  /** Categories the user added — the ones that can be removed. */
  custom: string[]
  onAdd: (name: string) => void
  onRemove: (name: string) => void
}

export function CategoryField({ value, onChange, options, custom, onAdd, onRemove }: CategoryFieldProps) {
  const { t } = useTranslation('learning')
  const [managing, setManaging] = useState(false)
  const [newName, setNewName] = useState('')

  const add = () => {
    const name = newName.trim()
    if (!name) return
    onAdd(name)
    onChange(name)
    setNewName('')
  }

  return (
    <div className="space-y-2">
      <ChoiceField label={t('common.category')} value={value} onChange={onChange} options={options} />
      <button
        type="button"
        aria-expanded={managing}
        onClick={() => setManaging((v) => !v)}
        className="py-1 text-sm text-(--accent) hover:underline"
      >
        {managing ? t('common.closeCategories') : t('common.manageCategories')}
      </button>
      {managing && (
        <div className="space-y-3 rounded-lg border border-(--border) p-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  add()
                }
              }}
              aria-label={t('common.newCategory')}
              placeholder={t('common.newCategory')}
              className={`${learningFieldClass} min-w-0`}
            />
            <button
              type="button"
              onClick={add}
              disabled={!newName.trim()}
              className={`${learningSecondaryBtnClass} shrink-0`}
            >
              <Plus className="h-4 w-4" aria-hidden />
              {t('common.add')}
            </button>
          </div>
          {custom.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {custom.map((name) => (
                <li
                  key={name}
                  className="flex items-center rounded-lg border border-(--border) pl-3 text-sm text-(--text-muted)"
                >
                  {name}
                  <button
                    type="button"
                    onClick={() => {
                      onRemove(name)
                      if (value === name) onChange('')
                    }}
                    className="p-2.5 transition-colors hover:text-(--danger)"
                    aria-label={t('common.removeCategoryAria', { name })}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export function FormActions({
  submitLabel,
  disabled,
  onCancel,
}: {
  submitLabel: string
  disabled?: boolean
  onCancel: () => void
}) {
  const { t } = useTranslation('learning')
  return (
    <div className="flex gap-2 pt-2 max-sm:flex-col">
      <button type="submit" disabled={disabled} className={learningPrimaryBtnClass}>
        {submitLabel}
      </button>
      <button type="button" onClick={onCancel} className={learningSecondaryBtnClass}>
        {t('common.cancel')}
      </button>
    </div>
  )
}
