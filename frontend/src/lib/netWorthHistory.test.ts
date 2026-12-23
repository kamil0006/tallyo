import { describe, expect, it } from 'vitest'
import { netWorthHistory } from './netWorthHistory'

const now = new Date(2026, 11, 22, 12)
const day = (d: number, h = 10) => new Date(2026, 11, d, h).toISOString()

describe('netWorthHistory', () => {
  it('rebuilds past values from today’s balances', () => {
    const points = netWorthHistory(
      [
        { id: 'bank', kind: 'asset', balance: 1500, createdAt: day(1) },
        { id: 'loan', kind: 'liability', balance: 400, createdAt: day(5) },
      ],
      [
        { accountId: 'bank', amount: 500, at: day(10) },
        { accountId: 'loan', amount: -100, at: day(15) },
      ],
      now
    )
    // 1000 → loan of 500 → +500 → 100 paid off → today
    expect(points.map((p) => p.value)).toEqual([1000, 500, 1000, 1100, 1100])
  })

  it('keeps one point per day and ignores changes of removed accounts', () => {
    const points = netWorthHistory(
      [{ id: 'cash', kind: 'asset', balance: 300 }],
      [
        { accountId: 'cash', amount: 50, at: day(22, 8) },
        { accountId: 'cash', amount: 50, at: day(22, 9) },
        { accountId: null, amount: 999, at: day(2) },
      ],
      now
    )
    expect(points.map((p) => p.value)).toEqual([300])
  })

  it('is empty without any dates to go by', () => {
    expect(netWorthHistory([{ id: 'cash', kind: 'asset', balance: 300 }], [], now)).toEqual([])
  })
})
