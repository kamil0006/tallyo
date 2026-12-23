import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { NetWorthChart } from '../../components/finance/FinanceCharts'
import {
  FinanceRow,
  financeCardClass,
  financeIconBtnClass,
  financeListClass,
} from '../../components/finance/FinanceRow'
import { AccountForm, AdjustmentForm } from '../../components/finance/NetWorthForms'
import { learningPrimaryBtnClass, learningSecondaryBtnClass } from '../../components/learning/learningFormClasses'
import { useUndoDelete } from '../../components/learning/UndoToast'
import { FinancePageSkeleton } from '../../components/skeletons'
import {
  useNetWorth,
  type NetWorthAccount,
  type NetWorthAdjustment,
  type NetWorthKind,
} from '../../hooks/useNetWorth'
import { formatPln } from '../../lib/currency'
import { activeDateLocale } from '../../lib/localDate'
import { getNetWorthAccountIcon } from '../../lib/netWorthAccountIcons'
import { getNwAssetAccentClasses } from '../../lib/netWorthAssetAccent'
import { netWorthHistory } from '../../lib/netWorthHistory'

/** What can be deleted here, told apart by a prefix of the pending id. */
type Removed = { id: string; account?: NetWorthAccount; adjustment?: NetWorthAdjustment }

export function FinancesNetWorth() {
  const { t } = useTranslation('finances')
  const data = useNetWorth()
  const [accountForm, setAccountForm] = useState<{ kind: NetWorthKind; editing?: NetWorthAccount } | null>(null)
  const [adjustmentForm, setAdjustmentForm] = useState<NetWorthAdjustment | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)

  const { pendingId, toast, scheduleDelete } = useUndoDelete<Removed>((id) => {
    const [type, rowId] = [id.slice(0, 3), id.slice(4)]
    if (type === 'acc') void data.remove(rowId)
    else {
      const row = data.adjustments.find((a) => a.id === rowId)
      if (row) void data.removeAdjustment(row)
    }
  })

  // While a delete can still be undone, the totals already show the result.
  const pendingAdjustment = data.adjustments.find((a) => `adj:${a.id}` === pendingId)
  const accounts = data.accounts
    .filter((a) => `acc:${a.id}` !== pendingId)
    .map((a) =>
      pendingAdjustment?.accountId === a.id ? { ...a, balance: a.balance - pendingAdjustment.amount } : a
    )
  const adjustments = data.adjustments.filter(
    (a) => a !== pendingAdjustment && !(a.accountId && `acc:${a.accountId}` === pendingId)
  )
  const historyKey = JSON.stringify([accounts, adjustments])
  const points = useMemo(() => {
    const [accountRows, adjustmentRows] = JSON.parse(historyKey) as [NetWorthAccount[], NetWorthAdjustment[]]
    return netWorthHistory(accountRows, adjustmentRows)
  }, [historyKey])

  if (data.loading) return <FinancePageSkeleton />

  const byKind = (kind: NetWorthKind) => accounts.filter((a) => a.kind === kind)
  const total = (kind: NetWorthKind) => byKind(kind).reduce((sum, a) => sum + a.balance, 0)
  const assets = total('asset')
  const liabilities = total('liability')
  const netWorth = assets - liabilities

  const deleteButton = (item: Removed, name: string) => (
    <button
      type="button"
      onClick={() => scheduleDelete(item, name)}
      aria-label={t('form.deleteAria', { name })}
      title={t('common:delete')}
      className={`${financeIconBtnClass} hover:text-(--danger)`}
    >
      <Trash2 className="h-4 w-4" />
    </button>
  )

  const renderAccount = (account: NetWorthAccount) => {
    const Icon = getNetWorthAccountIcon(account.iconKey)
    const iconColor = account.kind === 'asset' ? getNwAssetAccentClasses(account.accentKey).icon : 'text-(--tx-expense)'
    return (
      <FinanceRow
        key={account.id}
        marker={<Icon className={`h-5 w-5 ${iconColor}`} />}
        title={account.name}
        amount={formatPln(account.balance)}
        onOpen={() => setAccountForm({ kind: account.kind, editing: account })}
        actions={account.fixed ? undefined : deleteButton({ id: `acc:${account.id}`, account }, account.name)}
      />
    )
  }

  const section = (kind: NetWorthKind, title: string, sum: number, empty: string) => (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-(--text-primary)">{title}</h2>
        <p className="tabular-nums text-(--text-muted)">{formatPln(sum)}</p>
      </div>
      {byKind(kind).length > 0 ? (
        <ul className={financeListClass}>{byKind(kind).map(renderAccount)}</ul>
      ) : (
        <p className={`${financeCardClass} text-(--text-muted)`}>{empty}</p>
      )}
    </section>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-(--text-muted)">{t('netWorth.title')}</p>
          <p
            className={`mt-1 text-3xl font-semibold tabular-nums sm:text-4xl ${
              netWorth < 0 ? 'text-(--danger)' : 'text-(--text-primary)'
            }`}
          >
            {formatPln(netWorth)}
          </p>
          <p className="mt-1 text-sm text-(--text-muted)">{t('netWorth.explanation')}</p>
        </div>
        <div className="flex gap-2 max-sm:w-full max-sm:flex-col-reverse">
          <button
            type="button"
            onClick={() => setAccountForm({ kind: 'liability' })}
            className={learningSecondaryBtnClass}
          >
            <Plus className="h-4 w-4" aria-hidden />
            {t('netWorth.addLiability')}
          </button>
          <button type="button" onClick={() => setAccountForm({ kind: 'asset' })} className={learningPrimaryBtnClass}>
            <Plus className="h-4 w-4" aria-hidden />
            {t('netWorth.addAsset')}
          </button>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {section('asset', t('netWorth.assets'), assets, t('netWorth.noAssets'))}
        {section('liability', t('netWorth.liabilities'), liabilities, t('netWorth.noLiabilities'))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-(--text-primary)">{t('netWorth.trend')}</h2>
        <div className={financeCardClass}>
          {points.length > 1 ? (
            <NetWorthChart points={points} />
          ) : (
            <p className="text-(--text-muted)">{t('netWorth.noTrend')}</p>
          )}
        </div>
      </section>

      {adjustments.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">
            <button
              type="button"
              aria-expanded={historyOpen}
              onClick={() => setHistoryOpen((v) => !v)}
              className="flex min-h-11 items-center gap-2 text-(--text-primary) hover:text-(--accent)"
            >
              {t('netWorth.history')}
              <span className="font-normal tabular-nums text-(--text-muted)">{adjustments.length}</span>
              <ChevronDown
                className={`h-5 w-5 text-(--text-muted) transition-transform duration-200 motion-reduce:transition-none ${historyOpen ? 'rotate-180' : ''}`}
                aria-hidden
              />
            </button>
          </h2>
          {historyOpen && (
            <ul className={`${financeListClass} mt-2`}>
              {adjustments.map((row) => {
                // Paying off a debt is good news even though its amount goes down.
                const good = row.kind === 'liability' ? row.amount <= 0 : row.amount >= 0
                return (
                  <FinanceRow
                    key={row.id}
                    marker={good ? 'var(--positive)' : 'var(--danger)'}
                    title={row.accountName}
                    meta={[
                      new Date(row.at).toLocaleDateString(activeDateLocale(), {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      }),
                    ]}
                    note={row.description}
                    amount={formatPln(row.amount, { sign: true })}
                    onOpen={() => setAdjustmentForm(row)}
                    actions={deleteButton({ id: `adj:${row.id}`, adjustment: row }, row.accountName)}
                  />
                )
              })}
            </ul>
          )}
        </section>
      )}

      {accountForm && (
        <AccountForm
          key={accountForm.editing?.id ?? accountForm.kind}
          {...accountForm}
          onSubmit={(input) =>
            accountForm.editing ? data.update(accountForm.editing, input) : data.create(accountForm.kind, input)
          }
          onClose={() => setAccountForm(null)}
        />
      )}
      {adjustmentForm && (
        <AdjustmentForm
          key={adjustmentForm.id}
          row={adjustmentForm}
          onSubmit={(amount, description) => data.updateAdjustment(adjustmentForm, amount, description)}
          onClose={() => setAdjustmentForm(null)}
        />
      )}
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
