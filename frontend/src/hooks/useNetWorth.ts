import { useCallback, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { DEMO_NET_WORTH, useDemoData, type NetWorthPositionKey } from '../context/DemoDataContext'
import { netWorthApi } from '../lib/api/financeApi'
import { queryKeys } from '../lib/queryKeys'
import { safeRandomId } from '../lib/safeId'
import { useFinanceUsesApi } from './useFinanceUsesApi'

export type NetWorthKind = 'asset' | 'liability'

export type NetWorthAccount = {
  id: string
  name: string
  kind: NetWorthKind
  balance: number
  iconKey?: string | null
  accentKey?: string | null
  createdAt?: string
  /** One of the three positions the demo starts with: it can be updated but not renamed or removed. */
  fixed?: boolean
}

export type NetWorthAdjustment = {
  id: string
  /** Null for an old entry whose account can no longer be found. */
  accountId: string | null
  accountName: string
  kind: NetWorthKind
  amount: number
  description: string
  at: string
}

export type NetWorthAccountInput = {
  name: string
  balance: number
  iconKey: string
  accentKey: string | null
  /** Why the balance changed; kept in the history. */
  description: string
}

const DEMO_LIABILITIES_KEY = 'tallyo_demo_nw_liabilities_v1'
const DEMO_ASSETS_KEY = 'tallyo_demo_nw_custom_assets_v1'
const DEMO_LOG_KEY = 'tallyo_demo_nw_adjustment_log_v1'
const NO_DETAIL = '—'

type DemoAccount = {
  id: string
  name: string
  balance: number
  iconKey?: string
  accentKey?: string
  createdAt?: string
}

type DemoTarget =
  | { type: 'position'; key: NetWorthPositionKey }
  | { type: 'liability'; id: string }
  | { type: 'demoAsset'; id: string }

type DemoLogEntry = { id: string; at: string; headline: string; detail: string; amount: number; undo?: DemoTarget }

const POSITIONS: { key: NetWorthPositionKey; iconKey: string }[] = [
  { key: 'cash', iconKey: 'banknote' },
  { key: 'bankAccount', iconKey: 'creditCard' },
  { key: 'assets', iconKey: 'trendingUp' },
]
const positionId = (key: NetWorthPositionKey) => `position-${key}`

function isDemoAccount(x: unknown): x is DemoAccount {
  const o = x as DemoAccount | null
  return typeof o?.id === 'string' && typeof o.name === 'string' && typeof o.balance === 'number'
}

function isDemoLogEntry(x: unknown): x is DemoLogEntry {
  const o = x as DemoLogEntry | null
  return (
    typeof o?.id === 'string' &&
    typeof o.at === 'string' &&
    typeof o.headline === 'string' &&
    typeof o.detail === 'string' &&
    typeof o.amount === 'number'
  )
}

/** A demo list kept in localStorage. Saved right away, so a change made after leaving the page is not lost. */
function useStoredList<T>(key: string, isRow: (x: unknown) => x is T) {
  const load = useCallback((): T[] => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Array.isArray(parsed) ? parsed.filter(isRow) : []
    } catch {
      return []
    }
  }, [key, isRow])
  const [rows, setRows] = useState<T[]>(load)

  const update = (change: (rows: T[]) => T[]) => {
    const next = change(load())
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* ignore */
    }
    setRows(next)
  }
  return [rows, update] as const
}

const round = (n: number) => Math.round(n * 100) / 100

function useDemoNetWorth() {
  const { t } = useTranslation('finances')
  const demo = useDemoData()
  const positions = demo?.netWorth ?? DEMO_NET_WORTH
  const [assets, updateAssets] = useStoredList(DEMO_ASSETS_KEY, isDemoAccount)
  const [liabilities, updateLiabilities] = useStoredList(DEMO_LIABILITIES_KEY, isDemoAccount)
  const [log, updateLog] = useStoredList(DEMO_LOG_KEY, isDemoLogEntry)

  const accounts: NetWorthAccount[] = [
    ...POSITIONS.map(({ key, iconKey }) => ({
      id: positionId(key),
      name: t(`netWorth.position.${key}`),
      kind: 'asset' as const,
      balance: positions[key],
      iconKey,
      fixed: true,
    })),
    ...assets.map((a) => ({ ...a, kind: 'asset' as const })),
    ...liabilities.map((l) => ({ ...l, kind: 'liability' as const })),
  ]

  const adjustments: NetWorthAdjustment[] = log.map((row) => {
    // The oldest entries only remember the name of the account.
    const legacyName = row.headline.replace(/\s*\([^)]*\)$/, '').trim()
    const targetId = row.undo && (row.undo.type === 'position' ? positionId(row.undo.key) : row.undo.id)
    const account = accounts.find((a) => (targetId ? a.id === targetId : a.name === legacyName))
    return {
      id: row.id,
      accountId: account?.id ?? null,
      accountName: account?.name ?? row.headline,
      kind: account?.kind ?? 'asset',
      amount: row.amount,
      description: row.detail === NO_DETAIL ? '' : row.detail,
      at: row.at,
    }
  })

  const addToBalance = (accountId: string | null, delta: number) => {
    const position = POSITIONS.find((p) => positionId(p.key) === accountId)
    if (position) {
      demo?.updateNetWorthPosition(position.key, delta)
      return
    }
    const apply = (rows: DemoAccount[]) =>
      rows.map((r) => (r.id === accountId ? { ...r, balance: round(r.balance + delta) } : r))
    updateAssets(apply)
    updateLiabilities(apply)
  }

  const create = async (kind: NetWorthKind, input: NetWorthAccountInput) => {
    const row: DemoAccount = {
      id: safeRandomId(),
      name: input.name,
      balance: input.balance,
      iconKey: input.iconKey,
      accentKey: input.accentKey ?? undefined,
      createdAt: new Date().toISOString(),
    }
    if (kind === 'asset') updateAssets((rows) => [...rows, row])
    else updateLiabilities((rows) => [...rows, row])
  }

  const update = async (account: NetWorthAccount, input: NetWorthAccountInput) => {
    if (!account.fixed) {
      const apply = (rows: DemoAccount[]) =>
        rows.map((r) =>
          r.id === account.id
            ? { ...r, name: input.name, iconKey: input.iconKey, accentKey: input.accentKey ?? undefined }
            : r
        )
      updateAssets(apply)
      updateLiabilities(apply)
    }
    const delta = round(input.balance - account.balance)
    if (delta === 0) return
    addToBalance(account.id, delta)
    const position = POSITIONS.find((p) => positionId(p.key) === account.id)
    updateLog((rows) => [
      {
        id: safeRandomId(),
        at: new Date().toISOString(),
        headline: input.name,
        detail: input.description || NO_DETAIL,
        amount: delta,
        undo: position
          ? { type: 'position', key: position.key }
          : { type: account.kind === 'liability' ? 'liability' : 'demoAsset', id: account.id },
      },
      ...rows,
    ])
  }

  const remove = async (id: string) => {
    updateAssets((rows) => rows.filter((r) => r.id !== id))
    updateLiabilities((rows) => rows.filter((r) => r.id !== id))
    const gone = new Set(adjustments.filter((a) => a.accountId === id).map((a) => a.id))
    updateLog((rows) => rows.filter((r) => !gone.has(r.id)))
  }

  const updateAdjustment = async (row: NetWorthAdjustment, amount: number, description: string) => {
    if (amount !== row.amount) addToBalance(row.accountId, round(amount - row.amount))
    updateLog((rows) => rows.map((r) => (r.id === row.id ? { ...r, amount, detail: description || NO_DETAIL } : r)))
  }

  const removeAdjustment = async (row: NetWorthAdjustment) => {
    addToBalance(row.accountId, -row.amount)
    updateLog((rows) => rows.filter((r) => r.id !== row.id))
  }

  return { accounts, adjustments, create, update, remove, updateAdjustment, removeAdjustment }
}

function useApiNetWorth(enabled: boolean) {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const queryClient = useQueryClient()
  const accountsQuery = useQuery({
    queryKey: queryKeys.netWorthAccounts(userId),
    queryFn: netWorthApi.getAccounts,
    enabled: enabled && !!userId,
  })
  const adjustmentsQuery = useQuery({
    queryKey: queryKeys.netWorthAdjustments(userId),
    queryFn: netWorthApi.getAdjustments,
    enabled: enabled && !!userId,
  })

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.netWorthAccounts(userId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.netWorthAdjustments(userId) }),
    ])

  const accounts: NetWorthAccount[] = accountsQuery.data ?? []
  const adjustments: NetWorthAdjustment[] = (adjustmentsQuery.data ?? []).map((row) => ({
    id: row.id,
    accountId: row.accountId,
    accountName: row.account.name,
    kind: row.account.kind,
    amount: row.amount,
    description: row.description?.trim() ?? '',
    at: row.createdAt,
  }))

  const create = async (kind: NetWorthKind, input: NetWorthAccountInput) => {
    await netWorthApi.createAccount({
      name: input.name,
      kind,
      balance: input.balance,
      iconKey: input.iconKey,
      accentKey: input.accentKey,
    })
    await refresh()
  }

  const update = async (account: NetWorthAccount, input: NetWorthAccountInput) => {
    await netWorthApi.updateAccount(account.id, {
      name: input.name,
      iconKey: input.iconKey,
      accentKey: input.accentKey,
    })
    const delta = round(input.balance - account.balance)
    if (delta !== 0) {
      await netWorthApi.createAdjustment({
        accountId: account.id,
        amount: delta,
        description: input.description || undefined,
      })
    }
    await refresh()
  }

  const remove = async (id: string) => {
    await netWorthApi.deleteAccount(id)
    await refresh()
  }

  const updateAdjustment = async (row: NetWorthAdjustment, amount: number, description: string) => {
    await netWorthApi.updateAdjustment(row.id, {
      description,
      ...(amount !== row.amount ? { amount } : {}),
    })
    await refresh()
  }

  const removeAdjustment = async (row: NetWorthAdjustment) => {
    await netWorthApi.deleteAdjustment(row.id)
    await refresh()
  }

  return {
    accounts,
    adjustments,
    create,
    update,
    remove,
    updateAdjustment,
    removeAdjustment,
    loading: enabled && (accountsQuery.isPending || adjustmentsQuery.isPending),
  }
}

/** Accounts, debts and the changes of their balances — from the account, or the demo data. */
export function useNetWorth() {
  const useApi = useFinanceUsesApi()
  const api = useApiNetWorth(useApi)
  const demo = useDemoNetWorth()
  return useApi ? api : { ...demo, loading: false }
}
