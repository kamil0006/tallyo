import type { ReactNode } from 'react'
import { SkeletonCardShell, SkeletonRow } from '../skeletons'

/** Rows are equally tall in every section, so lists of the same length match. */
export const dashboardRowClass = 'min-h-18'

export function DashboardEmpty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-(--border) bg-(--bg-card) p-5 text-(--text-muted)">{children}</p>
}

export function DashboardListSkeleton() {
  return (
    <SkeletonCardShell>
      {[0, 1, 2].map((i) => (
        <SkeletonRow key={i} />
      ))}
    </SkeletonCardShell>
  )
}

/** A name with how far along it is. */
export function ProgressLine({ label, value, percent }: { label: string; value: string; percent: number }) {
  return (
    <>
      <span className="flex items-baseline justify-between gap-3">
        <span className="line-clamp-2 min-w-0 text-(--text-primary) [overflow-wrap:anywhere] group-hover:text-(--accent)">
          {label}
        </span>
        <span className="shrink-0 text-sm tabular-nums text-(--text-muted)">{value}</span>
      </span>
      <span className="mt-2 block h-2 overflow-hidden rounded-full bg-(--border)">
        <span
          className={`block h-full rounded-full ${percent >= 100 ? 'bg-(--positive)' : 'bg-(--accent)'}`}
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </span>
    </>
  )
}
