import { useState, type ReactNode } from 'react'
import { ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { learningPrimaryBtnClass } from './learningFormClasses'

/** Top of a Learning subpage: its name and the button that adds an item. */
export function LearningPageHeader({
  title,
  addLabel,
  onAdd,
}: {
  title: string
  addLabel: string
  onAdd: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold text-(--text-primary)">{title}</h2>
      <button type="button" onClick={onAdd} className={learningPrimaryBtnClass}>
        <Plus className="h-4 w-4" aria-hidden />
        {addLabel}
      </button>
    </div>
  )
}

export function LearningEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-(--border) bg-(--bg-card) p-5 text-sm text-(--text-muted)">{children}</p>
  )
}

/** Items sharing one status. Renders nothing when empty. */
export function LearningGroup<T>({
  title,
  items,
  renderItem,
  collapsed = false,
  footer,
}: {
  title: string
  items: T[]
  renderItem: (item: T) => ReactNode
  /** Start closed — for finished or abandoned things. */
  collapsed?: boolean
  /** Shown under the open list. */
  footer?: ReactNode
}) {
  const [open, setOpen] = useState(!collapsed)
  if (items.length === 0) return null

  const count = <span className="font-normal tabular-nums text-(--text-muted)">{items.length}</span>
  return (
    <section className="space-y-3">
      <h3 className="text-base font-medium text-(--text-primary)">
        {collapsed ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-11 items-center gap-2 hover:text-(--accent)"
          >
            {title} {count}
            <ChevronDown
              className={`h-4 w-4 text-(--text-muted) transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
              aria-hidden
            />
          </button>
        ) : (
          <>
            {title} {count}
          </>
        )}
      </h3>
      {open && (
        <ul className="divide-y divide-(--border) rounded-lg border border-(--border) bg-(--bg-card)">
          {items.map(renderItem)}
        </ul>
      )}
      {open && footer}
    </section>
  )
}

type LearningItemProps = {
  title: string
  badge?: ReactNode
  /** What comes next, or the takeaway — the line worth reading first. */
  highlight?: string
  meta?: (string | undefined | false)[]
  progress?: number
  actions?: ReactNode
  /** Keep everything on one line on phones too; for rows with short or no actions. */
  inline?: boolean
  onEdit: () => void
  onDelete: () => void
}

export function LearningItem({
  title,
  badge,
  highlight,
  meta = [],
  progress,
  actions,
  inline = !actions,
  onEdit,
  onDelete,
}: LearningItemProps) {
  const { t } = useTranslation('learning')
  const metaText = meta.filter(Boolean).join(' · ')
  const iconClass = 'rounded-lg p-3 text-(--text-muted) transition-colors hover:bg-(--bg-card-hover)'
  return (
    <li className={`flex items-center gap-x-4 gap-y-2 px-4 py-3 ${inline ? '' : 'flex-wrap'}`}>
      <div className={`min-w-0 flex-1 ${inline ? '' : 'basis-64'}`}>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <p className="font-medium text-(--text-primary)">{title}</p>
          {badge}
        </div>
        {highlight && <p className="mt-0.5 text-sm text-(--text-primary)/85">{highlight}</p>}
        {metaText && <p className="mt-0.5 text-sm text-(--text-muted)">{metaText}</p>}
        {progress !== undefined && <ProgressBar value={progress} className="mt-2.5 max-w-md" />}
      </div>
      <div className={`-mr-2 flex shrink-0 items-center gap-1 ${inline ? 'max-sm:gap-0' : 'max-sm:w-full'}`}>
        {actions}
        <button
          type="button"
          onClick={onEdit}
          aria-label={t('common.editAria', { name: title })}
          title={t('common.edit')}
          className={`${iconClass} hover:text-(--text-primary) max-sm:ml-auto`}
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={t('common.deleteAria', { name: title })}
          title={t('common.delete')}
          className={`${iconClass} hover:text-(--danger)`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  )
}

export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-(--border)">
        <div
          className="h-full rounded-full bg-(--accent) transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
      <span className="text-xs tabular-nums text-(--text-muted)">{value}%</span>
    </div>
  )
}

/** Text button for the action a row is most likely needed for. */
export const learningItemActionClass =
  'flex min-h-10 items-center gap-1.5 rounded-lg border border-(--border) px-3 text-sm text-(--text-primary) transition-colors hover:bg-(--bg-card-hover)'

export const learningItemLinkClass =
  'rounded-lg p-3 text-(--text-muted) transition-colors hover:bg-(--bg-card-hover) hover:text-(--text-primary)'
