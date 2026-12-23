import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { CalendarGrid } from '../components/calendar/CalendarGrid'
import { EntryRow } from '../components/calendar/EntryRow'
import { EventCategories } from '../components/calendar/EventCategories'
import { EventForm, type EventFormData } from '../components/calendar/EventForm'
import {
  NO_CATEGORY_COLOR,
  compareEntries,
  isYmd,
  stepPeriod,
  visibleDays,
  type CalendarEntry,
  type CalendarView,
} from '../components/calendar/calendarUtils'
import {
  learningChipClass,
  learningPrimaryBtnClass,
  learningSecondaryBtnClass,
} from '../components/learning/learningFormClasses'
import { useUndoDelete } from '../components/learning/UndoToast'
import { SimplePageSkeleton } from '../components/skeletons'
import { TodoForm, type TodoFormData } from '../components/todo/TodoForm'
import { useEvents, type DemoEvent } from '../context/EventsContext'
import { useTodos } from '../context/TodosContext'
import { capitalizeFirstPl } from '../lib/capitalizeFirst'
import { expandRecurringEvents } from '../lib/eventRecurrence'
import { activeDateLocale, parseLocalYmd, shiftYmd, todayYmd } from '../lib/localDate'
import { getPolishHolidays } from '../lib/polishHolidays'
import { formatTodoDueSummary, isArchivedTodo, todoTitle } from '../lib/todoDomain'
import { useTodoDueLabels } from '../lib/useTodoDueLabels'

const UPCOMING_DAYS = 60
const UPCOMING_LIMIT = 6

type OpenForm =
  | { kind: 'event'; initial: Partial<DemoEvent> & { date: string } }
  | { kind: 'task'; id?: string; initial: TodoFormData }

const LIST_CLASS = 'divide-y divide-(--border) rounded-lg border border-(--border) bg-(--bg-card)'

export function Calendar() {
  const { t } = useTranslation('calendar')
  const dueLabels = useTodoDueLabels()
  const {
    events,
    categories,
    addEvent,
    updateEvent,
    deleteEvent,
    addCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryVisibility,
    loading,
  } = useEvents()
  const { todos, addTodo, updateTodo, toggleTodo } = useTodos()
  const { pendingId, toast, scheduleDelete } = useUndoDelete<DemoEvent>((id) => void deleteEvent(id))
  const [view, setView] = useState<CalendarView>('month')
  const [showTasks, setShowTasks] = useState(true)
  const [form, setForm] = useState<OpenForm | null>(null)
  const [managing, setManaging] = useState(false)

  // The chosen day lives in the address, so search can link to it and a refresh keeps it.
  const [params, setParams] = useSearchParams()
  const today = todayYmd()
  const dateParam = params.get('date')
  const selected = isYmd(dateParam) ? dateParam : today
  const select = (day: string) => setParams(day === today ? {} : { date: day }, { replace: true })

  // The plan can be below the fold; picking a day on the grid brings it into view.
  const dayPlanRef = useRef<HTMLElement>(null)
  const selectOnGrid = (day: string) => {
    select(day)
    requestAnimationFrame(() => dayPlanRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  const days = useMemo(() => visibleDays(selected, view), [selected, view])

  const entriesBetween = useMemo(() => {
    const categoryById = new Map(categories.map((c) => [c.id, c]))
    const shownEvents = events.filter(
      (e) => e.id !== pendingId && (categoryById.get(e.category ?? '')?.isVisible ?? true)
    )
    const tasks = showTasks ? todos.filter((todo) => todo.dueDate && !isArchivedTodo(todo)) : []

    return (start: string, end: string): CalendarEntry[] => [
      ...expandRecurringEvents(shownEvents, start, end).map((event): CalendarEntry => {
        const category = categoryById.get(event.category ?? '')
        return {
          kind: 'event',
          id: event.id,
          day: event.date,
          time: event.time,
          title: event.title,
          color: category?.color ?? NO_CATEGORY_COLOR,
          category: category?.name,
          event,
        }
      }),
      ...tasks
        .filter((todo) => todo.dueDate! >= start && todo.dueDate! <= end)
        .map((todo): CalendarEntry => ({
          kind: 'task',
          id: todo.id,
          day: todo.dueDate!,
          time: todo.dueTime ?? undefined,
          title: capitalizeFirstPl(todoTitle(todo)),
          todo,
        })),
    ].sort(compareEntries)
  }, [events, categories, todos, showTasks, pendingId])

  const entriesByDay = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>()
    for (const entry of entriesBetween(days[0], days[days.length - 1])) {
      map.set(entry.day, [...(map.get(entry.day) ?? []), entry])
    }
    return map
  }, [entriesBetween, days])

  const upcoming = useMemo(
    () =>
      entriesBetween(today, shiftYmd(today, UPCOMING_DAYS))
        .filter((entry) => entry.day !== selected && !(entry.kind === 'task' && entry.todo.done))
        .slice(0, UPCOMING_LIMIT),
    [entriesBetween, today, selected]
  )

  // Days next to a year's end belong to two years.
  const holidays = useMemo(() => {
    const years = new Set([days[0], days[days.length - 1]].map((day) => Number(day.slice(0, 4))))
    return Object.assign({}, ...[...years].map((year) => getPolishHolidays(year, t))) as Record<string, string>
  }, [days, t])

  if (loading) {
    return <SimplePageSkeleton titleWidth="w-36" />
  }

  const locale = activeDateLocale()
  const formatDay = (day: string, options: Intl.DateTimeFormatOptions) =>
    capitalizeFirstPl(parseLocalYmd(day).toLocaleDateString(locale, options))
  const periodTitle =
    view === 'month'
      ? formatDay(selected, { month: 'long', year: 'numeric' })
      : new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).formatRange(
          parseLocalYmd(days[0]),
          parseLocalYmd(days[6])
        )
  const dayEntries = entriesByDay.get(selected) ?? []

  const filters = [
    ...categories.map((c) => ({
      id: c.id, name: c.name, color: c.color, visible: c.isVisible, toggle: () => toggleCategoryVisibility(c.id),
    })),
    { id: 'tasks', name: t('tasks'), color: 'var(--text-muted)', visible: showTasks, toggle: () => setShowTasks((v) => !v) },
  ]

  const addEventOn = (date: string) =>
    setForm({ kind: 'event', initial: { date, category: categories.some((c) => c.id === 'praca') ? 'praca' : '' } })

  const openEntry = (entry: CalendarEntry) => {
    if (entry.kind === 'task') {
      setForm({ kind: 'task', id: entry.todo.id, initial: entry.todo })
      return
    }
    const source = events.find((e) => e.id === (entry.event.sourceEventId ?? entry.event.id))
    if (source) setForm({ kind: 'event', initial: source })
  }

  const saveEvent = (data: EventFormData) => {
    const id = form?.kind === 'event' ? form.initial.id : undefined
    if (id) {
      void updateEvent(id, data)
    } else {
      void addEvent(data)
      select(data.date)
    }
  }

  const saveTask = ({ text, dueDate, dueTime, priority, category }: TodoFormData) => {
    const data = { text, dueDate, dueTime, priority, category }
    if (form?.kind === 'task' && form.id) updateTodo(form.id, data)
    else addTodo(data)
  }

  const renderEntry = (entry: CalendarEntry, dayLabel?: string) => (
    <EntryRow
      key={entry.id}
      entry={entry}
      dayLabel={dayLabel}
      onOpen={() => openEntry(entry)}
      onToggle={() => entry.kind === 'task' && toggleTodo(entry.todo.id, !entry.todo.done)}
    />
  )

  const arrowClass =
    'grid size-11 place-items-center rounded-lg text-(--text-muted) transition-colors hover:bg-(--bg-card-hover) hover:text-(--text-primary)'

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold tracking-tight text-(--text-primary) sm:text-3xl">
          {t('title')}
        </h1>
        <button type="button" onClick={() => addEventOn(selected)} className={learningPrimaryBtnClass}>
          <Plus className="h-4 w-4" aria-hidden />
          {t('addEvent')}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="-ml-2 flex items-center max-sm:w-full">
          <button
            type="button"
            onClick={() => select(stepPeriod(selected, view, -1, today))}
            aria-label={t(view === 'month' ? 'prevMonth' : 'prevWeek')}
            className={arrowClass}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => select(stepPeriod(selected, view, 1, today))}
            aria-label={t(view === 'month' ? 'nextMonth' : 'nextWeek')}
            className={arrowClass}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <h2 className="ml-2 text-lg font-semibold text-(--text-primary) sm:text-xl" aria-live="polite">
            {periodTitle}
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => select(today)}
            disabled={selected === today}
            className={`${learningChipClass(false)} disabled:opacity-50`}
          >
            {t('today')}
          </button>
          {(['month', 'week'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={learningChipClass(view === v)}
            >
              {t(`${v}View`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-6 min-[1700px]:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Beside the grid only on very wide screens, so that the grid always has room for titles. */}
        <div className="min-w-0 space-y-4 max-md:contents">
          <CalendarGrid
            days={days}
            view={view}
            selected={selected}
            today={today}
            entriesByDay={entriesByDay}
            holidays={holidays}
            onSelect={selectOnGrid}
            onOpen={openEntry}
          />
          <div className="flex flex-wrap items-center gap-x-1 max-md:order-last" role="group" aria-label={t('showAria')}>
            {filters.map(({ id, name, color, visible, toggle }) => (
              <button
                key={id}
                type="button"
                aria-pressed={visible}
                onClick={toggle}
                title={t(visible ? 'hide' : 'show', { name })}
                className={`flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-sm transition-colors hover:bg-(--bg-card-hover) ${
                  visible ? 'text-(--text-primary)' : 'text-(--text-muted) line-through opacity-60'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden />
                {name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setManaging(true)}
              className="min-h-10 px-2.5 text-sm text-(--accent) hover:underline"
            >
              {t('editCategories')}
            </button>
          </div>
        </div>

        <aside className="grid items-start gap-6 md:max-[1699px]:grid-cols-2">
          <section ref={dayPlanRef} className="scroll-my-4 space-y-3">
            <div>
              <h3 className="text-lg font-semibold text-(--text-primary)">
                {formatDay(selected, { weekday: 'long', day: 'numeric', month: 'long' })}
              </h3>
              {holidays[selected] && <p className="text-sm text-(--danger)">{holidays[selected]}</p>}
            </div>
            {dayEntries.length > 0 ? (
              <ul className={LIST_CLASS}>{dayEntries.map((entry) => renderEntry(entry))}</ul>
            ) : (
              <p className="text-(--text-muted)">{t('emptyDay')}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => addEventOn(selected)}
                className={`${learningSecondaryBtnClass} flex-1`}
              >
                <Plus className="h-4 w-4" aria-hidden />
                {t('event')}
              </button>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    kind: 'task',
                    initial: { text: '', dueDate: selected, dueTime: null, priority: 'medium', category: 'inne' },
                  })
                }
                className={`${learningSecondaryBtnClass} flex-1`}
              >
                <Plus className="h-4 w-4" aria-hidden />
                {t('task')}
              </button>
            </div>
          </section>

          {upcoming.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-semibold text-(--text-primary)">{t('upcoming')}</h3>
              <ul className={LIST_CLASS}>
                {upcoming.map((entry) =>
                  renderEntry(entry, capitalizeFirstPl(formatTodoDueSummary(entry.day, null, dueLabels)))
                )}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {form?.kind === 'event' && (
        <EventForm
          initial={form.initial}
          categories={categories}
          onSave={saveEvent}
          onDelete={form.initial.id ? () => scheduleDelete(form.initial as DemoEvent, form.initial.title ?? '') : undefined}
          onClose={() => setForm(null)}
        />
      )}
      {form?.kind === 'task' && (
        <TodoForm initial={form.initial} isNew={!form.id} onSave={saveTask} onClose={() => setForm(null)} />
      )}
      {managing && (
        <EventCategories
          categories={categories}
          onAdd={addCategory}
          onUpdate={updateCategory}
          onDelete={deleteCategory}
          onClose={() => setManaging(false)}
        />
      )}
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
