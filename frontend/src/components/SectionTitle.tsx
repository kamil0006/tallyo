import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** Heading of a section, with a link to the page that has the rest. */
export function SectionTitle({ children, to, linkLabel }: { children: ReactNode; to: string; linkLabel: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold text-(--text-primary)">{children}</h2>
      <Link to={to} className="shrink-0 py-2 text-sm text-(--accent) hover:underline">
        {linkLabel}
      </Link>
    </div>
  )
}
