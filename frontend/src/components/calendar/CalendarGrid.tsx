import { Circle, CircleCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { activeDateLocale, parseLocalYmd } from '../../lib/localDate'
import type { CalendarEntry, CalendarView } from './calendarUtils'

type CalendarGridProps = {
  days: string[]
  view: CalendarView
  selected: string
  today: string
  entriesByDay: Map<string, CalendarEntry[]>
  holidays: Record<string, string>
  onSelect: (day: string) => void
  onOpen: (entry: CalendarEntry) => void
}

function EntryLabel({ entry, showTime, lines }: { entry: CalendarEntry; showTime: boolean; lines: string }) {
  const done = entry.kind === 'task' && entry.todo.done
  const TaskIcon = done ? CircleCheck : Circle
  return (
    <>
      {entry.kind === 'event' ? (
        <span className="min-h-4 w-1 shrink-0 self-stretch rounded-full" style={{ backgroundColor: entry.color }} />
      ) : (
        <TaskIcon className="mt-0.5 h-3 w-3 shrink-0 xl:h-4 xl:w-4 text-(--text-muted)" aria-hidden />
      )}
      <span className={`min-w-0 ${lines} ${done ? 'text-(--text-muted) line-through' : 'text-(--text-primary)'}`}>
        {showTime && entry.time && <span className="block text-(--text-muted)">{entry.time}</span>}
        {entry.title}
      </span>
    </>
  )
}

/** Month or week. Phones show a dot per entry, larger screens the titles. */
export function CalendarGrid({
  days,
  view,
  selected,
  today,
  entriesByDay,
  holidays,
  onSelect,
  onOpen,
}: CalendarGridProps) {
  const { t } = useTranslation('calendar')
  const weekDayNames = t('weekDayShort', { returnObjects: true }) as string[]
  const month = selected.slice(0, 7)
  const limit = view === 'week' ? 8 : 4

  return (
    <div className="overflow-hidden rounded-lg border border-(--border) bg-(--bg-card)">
      <div className="grid grid-cols-7 border-b border-(--border)" aria-hidden>
        {weekDayNames.map((name) => (
          <div key={name} className="py-2.5 text-center text-sm text-(--text-muted) xl:text-base">
            {name}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px bg-(--border)">
        {days.map((day) => {
          const entries = entriesByDay.get(day) ?? []
          // One row more than the limit fits as well as "+1 more" would.
          const shown = entries.length > limit ? entries.slice(0, limit - 1) : entries
          // Titles wrap where there is room for it.
          const lines =
            view === 'week'
              ? 'line-clamp-3 [overflow-wrap:anywhere]'
              : entries.length <= 2
                ? 'line-clamp-2 [overflow-wrap:anywhere]'
                : 'truncate'
          const holiday = holidays[day]
          const isSelected = day === selected
          const dimmed = view === 'month' && !day.startsWith(month)
          const label = parseLocalYmd(day).toLocaleDateString(activeDateLocale(), {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })
          return (
            <div
              key={day}
              className={`relative flex min-w-0 flex-col p-1 transition-colors sm:p-2 ${
                view === 'week' ? 'min-h-16 sm:min-h-96' : 'min-h-14 sm:min-h-37'
              } ${isSelected ? 'bg-(--bg-card-hover)' : 'bg-(--bg-card) hover:bg-(--bg-card-hover)/60'}`}
            >
              <button
                type="button"
                onClick={() => onSelect(day)}
                aria-label={[label, holiday, entries.length > 0 && t('entries', { count: entries.length })]
                  .filter(Boolean)
                  .join(', ')}
                aria-pressed={isSelected}
                aria-current={day === today ? 'date' : undefined}
                title={holiday}
                className={`absolute inset-0 ${isSelected ? 'ring-2 ring-(--accent)/70 ring-inset' : ''}`}
              />
              <div className="pointer-events-none flex items-center gap-1.5 max-sm:justify-center">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base tabular-nums ${
                    day === today
                      ? 'bg-(--accent) font-semibold text-(--bg-dark)'
                      : holiday
                        ? 'text-(--danger)'
                        : 'text-(--text-primary)'
                  } ${dimmed ? 'opacity-40' : ''}`}
                >
                  {parseLocalYmd(day).getDate()}
                </span>
                {holiday && (
                  <span className={`truncate text-xs text-(--danger) max-sm:hidden xl:text-sm ${dimmed ? 'opacity-40' : ''}`}>
                    {holiday}
                  </span>
                )}
              </div>
              <div className="pointer-events-none mt-0.5 flex justify-center gap-0.5 sm:hidden">
                {entries.slice(0, 4).map((entry) => (
                  <span
                    key={entry.id}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: entry.kind === 'event' ? entry.color : 'var(--text-muted)' }}
                  />
                ))}
              </div>
              <div className={`mt-1 space-y-0.5 max-sm:hidden ${dimmed ? 'opacity-40' : ''}`}>
                {shown.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onOpen(entry)}
                    title={entry.time ? `${entry.time} ${entry.title}` : entry.title}
                    className="relative flex w-full items-start gap-1.5 rounded px-1 py-0.5 text-left text-xs hover:bg-(--border) xl:text-sm"
                  >
                    <EntryLabel entry={entry} showTime={view === 'week'} lines={lines} />
                  </button>
                ))}
                {shown.length < entries.length && (
                  <p className="pointer-events-none px-1 text-xs text-(--text-muted) xl:text-sm">
                    {t('more', { count: entries.length - shown.length })}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
