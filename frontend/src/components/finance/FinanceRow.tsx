import type { ReactNode } from 'react'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'

export const financeListClass =
  'divide-y divide-(--border) overflow-hidden rounded-lg border border-(--border) bg-(--bg-card)'

export const financeCardClass = 'rounded-lg border border-(--border) bg-(--bg-card) p-4 sm:p-5'

export const financeIconBtnClass =
  'rounded-lg p-3 text-(--text-muted) transition-colors hover:bg-(--bg-card-hover) hover:text-(--text-primary)'

type FinanceRowProps = {
  /** A category colour, or an icon in its place. */
  marker: string | ReactNode
  title: string
  meta?: (string | null | undefined | false)[]
  note?: string | null
  amount: string
  amountClass?: string
  /** Under the amount, e.g. the amount in PLN of a payment in euro. */
  amountNote?: string | null
  /** Opens the item. Without it the row is only for reading. */
  onOpen?: () => void
  actions?: ReactNode
}

/** One item with an amount, on every list in Finances. */
export function FinanceRow({
  marker,
  title,
  meta = [],
  note,
  amount,
  amountClass = 'text-(--text-primary)',
  amountNote,
  onOpen,
  actions,
}: FinanceRowProps) {
  const metaText = meta.filter(Boolean).join(' · ')
  const content = (
    <>
      <span className="flex w-5 shrink-0 justify-center" aria-hidden>
        {typeof marker === 'string' ? (
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: marker }} />
        ) : (
          marker
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`line-clamp-2 text-(--text-primary) [overflow-wrap:anywhere] ${onOpen ? 'group-hover:text-(--accent)' : ''}`}
        >
          {capitalizeFirstPl(title)}
        </span>
        {metaText && <span className="mt-0.5 block text-sm text-(--text-muted)">{metaText}</span>}
        {note && (
          <span className="mt-0.5 line-clamp-2 text-sm text-(--text-primary)/80 [overflow-wrap:anywhere]">{note}</span>
        )}
      </span>
      <span className="shrink-0 text-right">
        <span className={`block font-medium tabular-nums ${amountClass}`}>{amount}</span>
        {amountNote && <span className="mt-0.5 block text-sm tabular-nums text-(--text-muted)">{amountNote}</span>}
      </span>
    </>
  )
  const layout = `flex min-w-0 flex-1 items-center gap-3 py-3 pl-3 text-left ${actions ? 'pr-1' : 'pr-4'}`

  return (
    <li className="flex items-center">
      {onOpen ? (
        <button type="button" onClick={onOpen} className={`group ${layout}`}>
          {content}
        </button>
      ) : (
        <div className={layout}>{content}</div>
      )}
      {actions && <div className="flex shrink-0 items-center pr-1">{actions}</div>}
    </li>
  )
}
