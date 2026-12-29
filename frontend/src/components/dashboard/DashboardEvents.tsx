import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useEvents } from '../../context/EventsContext'
import { expandRecurringEvents } from '../../lib/eventRecurrence'
import { shiftYmd, todayYmd } from '../../lib/localDate'
import { formatTodoDueSummary } from '../../lib/todoDomain'
import { useTodoDueLabels } from '../../lib/useTodoDueLabels'
import { financeListClass } from '../finance/FinanceRow'
import { SectionTitle } from '../SectionTitle'
import { DashboardEmpty, DashboardListSkeleton, dashboardRowClass } from './DashboardParts'

const LIMIT = 4

export function DashboardEvents() {
  const { t } = useTranslation('dashboard')
  const { events, categories, loading } = useEvents()
  const dayLabels = useTodoDueLabels()
  const today = todayYmd()
  const upcoming = useMemo(
    () => expandRecurringEvents(events, today, shiftYmd(today, 366)).slice(0, LIMIT),
    [events, today]
  )

  return (
    <section>
      <SectionTitle to="/calendar" linkLabel={t('calendar')}>
        {t('events')}
      </SectionTitle>
      {loading ? (
        <DashboardListSkeleton />
      ) : upcoming.length === 0 ? (
        <DashboardEmpty>{t('noEvents')}</DashboardEmpty>
      ) : (
        <ul className={financeListClass}>
          {upcoming.map((event) => (
            <li key={event.id}>
              <Link to={`/calendar?date=${event.date}`} className={`group flex items-center gap-3 px-4 py-3 ${dashboardRowClass}`}>
                <span
                  aria-hidden
                  className="h-9 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: categories.find((c) => c.id === event.category)?.color ?? event.color ?? 'var(--accent)' }}
                />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-(--text-primary) [overflow-wrap:anywhere] group-hover:text-(--accent)">
                    {event.title}
                  </span>
                  <span className="mt-0.5 block text-sm text-(--text-muted) first-letter:uppercase">
                    {formatTodoDueSummary(event.date, event.time ?? null, dayLabels)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
