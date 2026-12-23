import { Check, Repeat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CalendarEntry } from './calendarUtils'

type EntryRowProps = {
  entry: CalendarEntry
  /** The day, on lists that cover more than one. */
  dayLabel?: string
  onOpen: () => void
  onToggle: () => void
}

/** An event or a task on the day's list. A task can be ticked off here. */
export function EntryRow({ entry, dayLabel, onOpen, onToggle }: EntryRowProps) {
  const { t } = useTranslation('calendar')
  const isTask = entry.kind === 'task'
  const done = isTask && entry.todo.done
  const meta = [dayLabel, entry.time, isTask ? t('task') : entry.category].filter(Boolean).join(' · ')

  return (
    <li className="flex items-stretch">
      {isTask ? (
        <button
          type="button"
          onClick={onToggle}
          aria-label={t(done ? 'todo:markOpen' : 'todo:markDone', { name: entry.title })}
          className="group flex w-12 shrink-0 items-center justify-center"
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors ${
              done
                ? 'border-(--positive) bg-(--positive) text-(--bg-dark)'
                : 'border-(--text-muted)/50 group-hover:border-(--positive)'
            }`}
          >
            {done && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
          </span>
        </button>
      ) : (
        <span className="flex w-12 shrink-0 items-center justify-center" aria-hidden>
          <span className="h-8 w-1 rounded-full" style={{ backgroundColor: entry.color }} />
        </span>
      )}
      <button type="button" onClick={onOpen} className="group min-w-0 flex-1 py-2.5 pr-4 text-left">
        <span
          className={`line-clamp-2 [overflow-wrap:anywhere] group-hover:text-(--accent) ${
            done ? 'text-(--text-muted) line-through' : 'text-(--text-primary)'
          }`}
        >
          {entry.title}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 text-sm text-(--text-muted)">
          {meta}
          {entry.kind === 'event' && entry.event.sourceEventId && (
            <Repeat className="h-3.5 w-3.5" aria-label={t('repeats')} />
          )}
        </span>
      </button>
    </li>
  )
}
