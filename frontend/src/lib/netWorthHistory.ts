import { formatLocalYmd } from './localDate'

type AccountLike = { id: string; kind: 'asset' | 'liability'; balance: number; createdAt?: string }
type AdjustmentLike = { accountId: string | null; amount: number; at: string }

/** The list the server returns stops at this many entries. */
const HISTORY_LIMIT = 100

/**
 * Net worth over time, worked out backwards from today's balances and the recorded changes.
 * One point per day on which something changed, plus today. Accounts without `createdAt` count from the start.
 */
export function netWorthHistory(
  accounts: AccountLike[],
  adjustments: AdjustmentLike[],
  now = new Date()
): { at: number; value: number }[] {
  const sign = new Map(accounts.map((a) => [a.id, a.kind === 'liability' ? -1 : 1]))
  const events: { at: number; delta: number }[] = []
  let value = 0

  for (const account of accounts) {
    const changes = adjustments.filter((a) => a.accountId === account.id)
    const initial = (account.balance - changes.reduce((s, a) => s + a.amount, 0)) * sign.get(account.id)!
    if (account.createdAt) events.push({ at: Date.parse(account.createdAt), delta: initial })
    else value += initial
    for (const change of changes) {
      events.push({ at: Date.parse(change.at), delta: change.amount * sign.get(account.id)! })
    }
  }
  events.sort((a, b) => a.at - b.at)

  const byDay = new Map<string, { at: number; value: number }>()
  for (const event of events) {
    value += event.delta
    byDay.set(formatLocalYmd(new Date(event.at)), { at: event.at, value })
  }
  // Changes older than the oldest one we have are unknown, so the line starts there.
  const from =
    adjustments.length >= HISTORY_LIMIT ? Math.min(...adjustments.map((a) => Date.parse(a.at))) : -Infinity
  const points = [...byDay.values()].filter((p) => p.at >= from)
  if (points.length > 0 && formatLocalYmd(new Date(points[points.length - 1].at)) !== formatLocalYmd(now)) {
    points.push({ at: now.getTime(), value })
  }
  return points
}
