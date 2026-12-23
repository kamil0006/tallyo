import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  NetWorthAccount,
  NetWorthAccountInput,
  NetWorthAdjustment,
  NetWorthKind,
} from '../../hooks/useNetWorth'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import { formatPln } from '../../lib/currency'
import { amountToInput, parseAmount } from '../../lib/financeSummary'
import {
  getNetWorthAccountIcon,
  getNetWorthAccountIconKey,
  NW_ASSET_ICON_OPTIONS,
  NW_LIABILITY_ICON_OPTIONS,
} from '../../lib/netWorthAccountIcons'
import {
  getNwAssetAccentClasses,
  normalizeNwAssetAccentKey,
  NW_ASSET_ACCENT_OPTIONS,
} from '../../lib/netWorthAssetAccent'
import { ChoiceField, TextField } from '../learning/LearningFields'
import { LearningModal } from '../learning/LearningModal'
import { FinanceFormFooter, NoteField } from './FinanceFields'
import { useFormSubmit } from './useFormSubmit'

/** The server keeps descriptions up to this length. */
const DESCRIPTION_LIMIT = 200

type AccountFormProps = {
  kind: NetWorthKind
  editing?: NetWorthAccount
  onSubmit: (input: NetWorthAccountInput) => Promise<void>
  onClose: () => void
}

/** Adds something owned or owed, or updates it: type today's value and the difference goes to the history. */
export function AccountForm({ kind, editing, onSubmit, onClose }: AccountFormProps) {
  const { t } = useTranslation('finances')
  const [name, setName] = useState(editing?.name ?? '')
  const [balance, setBalance] = useState(editing ? amountToInput(editing.balance) : '')
  const [description, setDescription] = useState('')
  const [iconKey, setIconKey] = useState(editing?.iconKey ?? getNetWorthAccountIconKey(kind))
  const [accentKey, setAccentKey] = useState(normalizeNwAssetAccentKey(editing?.accentKey))
  const { error, setError, saving, submit } = useFormSubmit(onClose)

  const isAsset = kind === 'asset'
  const value = parseAmount(balance)
  const difference = editing && value !== null ? Math.round((value - editing.balance) * 100) / 100 : 0
  const title = editing
    ? editing.name
    : isAsset
      ? t('netWorth.newAsset')
      : t('netWorth.newLiability')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    // An account can be overdrawn, but a debt below zero makes no sense.
    if (value === null || (!isAsset && value < 0)) return setError(t('form.amountInvalid'))
    void submit(() =>
      onSubmit({
        name: capitalizeFirstPl(name),
        balance: value,
        iconKey,
        accentKey: isAsset ? accentKey : null,
        description: description.trim(),
      })
    )
  }

  return (
    <LearningModal onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {!editing?.fixed && (
          <TextField label={t('form.name')} value={name} onChange={setName} required autoFocus={!editing} />
        )}
        <div>
          <TextField
            label={isAsset ? t('netWorth.assetValue') : t('netWorth.liabilityValue')}
            value={balance}
            onChange={setBalance}
            inputMode="decimal"
            required
          />
          {difference !== 0 && editing && (
            <p className="mt-2 text-sm text-(--text-muted)">
              {t('netWorth.difference', {
                from: formatPln(editing.balance),
                change: formatPln(difference, { sign: true }),
              })}
            </p>
          )}
        </div>
        {difference !== 0 && (
          <NoteField
            label={t('netWorth.changeDescription')}
            value={description}
            onChange={setDescription}
            maxLength={DESCRIPTION_LIMIT}
          />
        )}
        {!editing?.fixed && (
          <>
            <ChoiceField
              label={t('netWorth.icon')}
              value={iconKey}
              onChange={setIconKey}
              options={(isAsset ? NW_ASSET_ICON_OPTIONS : NW_LIABILITY_ICON_OPTIONS).map(({ key, label }) => {
                const Icon = getNetWorthAccountIcon(key)
                return {
                  value: key,
                  label: (
                    <span title={label}>
                      <Icon className="h-5 w-5" aria-hidden />
                      <span className="sr-only">{label}</span>
                    </span>
                  ),
                }
              })}
            />
            {isAsset && (
              <ChoiceField
                label={t('netWorth.color')}
                value={accentKey}
                onChange={setAccentKey}
                options={NW_ASSET_ACCENT_OPTIONS.map(({ key, label }) => ({
                  value: key,
                  label: (
                    <span title={label}>
                      <span className={`block h-5 w-5 rounded-full ${getNwAssetAccentClasses(key).swatch}`} aria-hidden />
                      <span className="sr-only">{label}</span>
                    </span>
                  ),
                }))}
              />
            )}
          </>
        )}
        <FinanceFormFooter error={error} saving={saving} isEdit={!!editing} onCancel={onClose} />
      </form>
    </LearningModal>
  )
}

type AdjustmentFormProps = {
  row: NetWorthAdjustment
  onSubmit: (amount: number, description: string) => Promise<void>
  onClose: () => void
}

/** Corrects an entry of the history. */
export function AdjustmentForm({ row, onSubmit, onClose }: AdjustmentFormProps) {
  const { t } = useTranslation('finances')
  const [amount, setAmount] = useState(amountToInput(row.amount))
  const [description, setDescription] = useState(row.description)
  const { error, setError, saving, submit } = useFormSubmit(onClose)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const value = parseAmount(amount)
    if (value === null) return setError(t('form.amountInvalid'))
    void submit(() => onSubmit(value, description.trim()))
  }

  return (
    <LearningModal onClose={onClose} title={row.accountName}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          {/* A full keyboard on phones: the decimal one has no minus sign. */}
          <TextField label={t('netWorth.changeAmount')} value={amount} onChange={setAmount} required />
          <p className="mt-2 text-sm text-(--text-muted)">{t('netWorth.changeAmountHint')}</p>
        </div>
        <NoteField
          label={t('netWorth.changeDescription')}
          value={description}
          onChange={setDescription}
          maxLength={DESCRIPTION_LIMIT}
        />
        <FinanceFormFooter error={error} saving={saving} isEdit onCancel={onClose} />
      </form>
    </LearningModal>
  )
}
