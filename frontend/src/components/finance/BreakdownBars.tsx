import { Link } from 'react-router-dom'
import { formatPln, formatShare } from '../../lib/currency'

export type BreakdownItem = {
  key: string
  label: string
  amount: number
  color?: string
  /** Where the row leads, e.g. to these transactions. */
  to?: string
}

/** Amounts compared by the length of a bar. `total` adds the share of each. */
export function BreakdownBars({ items, total }: { items: BreakdownItem[]; total?: number }) {
  const max = Math.max(...items.map((i) => i.amount), 0)
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const row = (
          <>
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 text-(--text-primary) [overflow-wrap:anywhere] group-hover:text-(--accent)">
                {item.label}
              </span>
              <span className="shrink-0 tabular-nums text-(--text-primary)">
                {formatPln(item.amount)}
                {total ? (
                  <span className="ml-2 inline-block w-10 text-right text-sm text-(--text-muted)">
                    {formatShare(item.amount / total)}
                  </span>
                ) : null}
              </span>
            </span>
            <span className="mt-1.5 block h-2">
              <span
                className="block h-full rounded-r bg-(--accent)"
                style={{ width: max > 0 ? `${Math.max(1, (item.amount / max) * 100)}%` : 0, backgroundColor: item.color }}
              />
            </span>
          </>
        )
        return (
          <li key={item.key}>
            {item.to ? (
              <Link to={item.to} className="group -mx-2 block rounded-lg px-2 py-2 hover:bg-(--bg-card-hover)">
                {row}
              </Link>
            ) : (
              <div className="py-2">{row}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
