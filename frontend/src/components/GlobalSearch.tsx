import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  Clock,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Play,
  Plus,
  Receipt,
  Repeat,
  Search,
  Target,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEvents } from '../context/EventsContext'
import { useGlobalSearch } from '../context/GlobalSearchContext'
import { useHabits } from '../context/HabitsContext'
import { useLearning } from '../context/LearningContext'
import { usePomodoro } from '../context/PomodoroContext'
import { useQuickAdd } from '../context/QuickAddContext'
import { useTodos } from '../context/TodosContext'
import { expandRecurringEvents } from '../lib/eventRecurrence'
import { activeDateLocale, parseLocalYmd, shiftYmd, todayYmd } from '../lib/localDate'
import { matchesSearch, searchRank } from '../lib/searchText'
import { formatTodoDueSummary, isArchivedTodo, todoTitle } from '../lib/todoDomain'
import { useTodoDueLabels } from '../lib/useTodoDueLabels'
import { ModalShell } from './ModalShell'

const MAX_PER_GROUP = 5

type Result = {
  id: string
  label: string
  /** Extra words the query may match, not shown. */
  keywords?: string
  /** Muted text on the right: the parent section, a date. */
  meta?: string
  shortcut?: string
  icon: LucideIcon
  run: () => void
}

type ResultGroup = { id: string; title: string; results: Result[] }

/** Quick actions and sections; with a query also subpages and the user's own items. */
function useSearchResults(query: string): ResultGroup[] {
  const { t } = useTranslation('nav')
  const navigate = useNavigate()
  const { openTransaction, openQuickTodo } = useQuickAdd()
  const { open: openTimer } = usePomodoro()
  const { todos } = useTodos()
  const { events } = useEvents()
  const { habits } = useHabits()
  const learning = useLearning()
  const dueLabels = useTodoDueLabels()

  return useMemo(() => {
    const q = query.trim()
    const go = (route: string) => () => navigate(route)
    const find = (results: Result[]) =>
      results
        .filter((r) => matchesSearch(`${r.label} ${r.keywords ?? ''}`, q))
        .sort((a, b) => searchRank(a.label, q) - searchRank(b.label, q))
    const keywords = (section: string) =>
      (t(`search_modal.keywords.${section}`, { returnObjects: true }) as string[]).join(' ')

    const actions: Result[] = [
      { id: 'a-expense', label: t('search_modal.addExpense'), shortcut: 'Ctrl E', icon: Plus, run: () => openTransaction('expense') },
      { id: 'a-income', label: t('search_modal.addIncome'), shortcut: 'Ctrl I', icon: Plus, run: () => openTransaction('income') },
      { id: 'a-todo', label: t('search_modal.addTodo'), shortcut: 'Ctrl Shift L', icon: Plus, run: openQuickTodo },
      { id: 'a-timer', label: t('search_modal.openTimer'), icon: Play, run: openTimer },
    ]

    const section = (id: string, route: string, icon: LucideIcon): Result => ({
      id: `s-${id}`, label: t(id), keywords: keywords(id), icon, run: go(route),
    })
    const page = (parent: string, key: string, route: string, icon: LucideIcon): Result => ({
      id: `p-${key}`, label: t(`search_modal.children.${key}`), meta: t(parent), icon, run: go(route),
    })
    const places: Result[] = [
      section('dashboard', '/dashboard', LayoutDashboard),
      section('calendar', '/calendar', Calendar),
      section('todo', '/todo', CheckSquare),
      section('finances', '/finances', Wallet),
      section('habits', '/habits', Target),
      section('learning', '/learning', GraduationCap),
    ]
    if (!q) {
      return [
        { id: 'actions', title: t('search_modal.groups.actions'), results: actions },
        { id: 'places', title: t('search_modal.groups.places'), results: places },
      ]
    }
    places.push(
      page('finances', 'financesTransactions', '/finances/transactions', Receipt),
      page('finances', 'financesRecurring', '/finances/recurring', Repeat),
      page('finances', 'financesNetWorth', '/finances/net-worth', Wallet),
      page('finances', 'financesAnalytics', '/finances/analytics', BarChart3),
      page('learning', 'learningHours', '/learning/hours', Clock),
      page('learning', 'learningCourses', '/learning/courses', GraduationCap),
      page('learning', 'learningProjects', '/learning/projects', FolderKanban),
      page('learning', 'learningBooks', '/learning/books', BookOpen),
      page('learning', 'learningCertificates', '/learning/certificates', Award)
    )

    const tasks: Result[] = todos
      .filter((todo) => !isArchivedTodo(todo))
      .map((todo) => ({
        id: `t-${todo.id}`,
        label: todoTitle(todo),
        keywords: todo.text,
        meta: todo.done
          ? t('search_modal.done')
          : todo.dueDate
            ? formatTodoDueSummary(todo.dueDate, null, dueLabels)
            : undefined,
        icon: CheckSquare,
        run: go('/todo'),
      }))

    // The nearest date of each event, then past ones from the latest; a repeating event is listed once.
    const today = todayYmd()
    const seen = new Set<string>()
    const eventResults: Result[] = [
      ...expandRecurringEvents(events, today, shiftYmd(today, 366)),
      ...[...events].sort((a, b) => b.date.localeCompare(a.date)),
    ]
      .filter((e) => {
        const source = e.sourceEventId ?? e.id
        if (seen.has(source)) return false
        seen.add(source)
        return true
      })
      .map((e) => ({
        id: `e-${e.id}`,
        label: e.title,
        meta: parseLocalYmd(e.date).toLocaleDateString(activeDateLocale(), { day: 'numeric', month: 'short' }),
        icon: Calendar,
        run: go(`/calendar?date=${e.date}`),
      }))

    const habitResults: Result[] = habits
      .filter((h) => !h.archivedAt)
      .map((h) => ({ id: `h-${h.id}`, label: h.name, icon: Target, run: go('/habits') }))

    const learningResults: Result[] = [
      ...(learning?.courses ?? []).map((c) => ({
        id: `c-${c.id}`, label: c.name, meta: t('search_modal.children.learningCourses'), icon: GraduationCap, run: go('/learning/courses'),
      })),
      ...(learning?.projects ?? []).map((p) => ({
        id: `pr-${p.id}`, label: p.name, meta: t('search_modal.children.learningProjects'), icon: FolderKanban, run: go('/learning/projects'),
      })),
      ...(learning?.books ?? []).map((b) => ({
        id: `b-${b.id}`, label: b.title, keywords: b.author, meta: t('search_modal.children.learningBooks'), icon: BookOpen, run: go('/learning/books'),
      })),
      ...(learning?.certifications ?? []).map((c) => ({
        id: `ce-${c.id}`, label: c.name, keywords: c.issuer, meta: t('search_modal.children.learningCertificates'), icon: Award, run: go('/learning/certificates'),
      })),
    ]

    return [
      { id: 'places', title: t('search_modal.groups.places'), results: find(places) },
      { id: 'actions', title: t('search_modal.groups.actions'), results: find(actions) },
      { id: 'tasks', title: t('todo'), results: find(tasks).slice(0, MAX_PER_GROUP) },
      { id: 'events', title: t('calendar'), results: find(eventResults).slice(0, MAX_PER_GROUP) },
      { id: 'habits', title: t('habits'), results: find(habitResults).slice(0, MAX_PER_GROUP) },
      { id: 'learning', title: t('learning'), results: find(learningResults).slice(0, MAX_PER_GROUP) },
    ].filter((group) => group.results.length > 0)
  }, [query, t, navigate, openTransaction, openQuickTodo, openTimer, todos, events, habits, learning, dueLabels])
}

function SearchPanel({ inputRef, onClose }: { inputRef: RefObject<HTMLInputElement | null>; onClose: () => void }) {
  const { t } = useTranslation('nav')
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const groups = useSearchResults(query)
  const flat = groups.flatMap((group) => group.results)
  const active = flat[activeIndex]

  const select = (result: Result) => {
    onClose()
    result.run()
  }

  const moveTo = (index: number) => {
    const next = (index + flat.length) % flat.length
    setActiveIndex(next)
    listRef.current?.querySelector(`#search-${CSS.escape(flat[next].id)}`)?.scrollIntoView({ block: 'nearest' })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (flat.length === 0) return
    if (e.key === 'ArrowDown') moveTo(activeIndex + 1)
    else if (e.key === 'ArrowUp') moveTo(activeIndex - 1)
    else if (e.key === 'Enter' && active) select(active)
    else return
    e.preventDefault()
  }

  return (
    <>
      <div className="global-search-field flex items-center gap-3 border-b border-(--border) pr-2 pl-4">
        <Search className="h-5 w-5 shrink-0 text-(--text-muted)" aria-hidden />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded
          aria-controls="search-results"
          aria-activedescendant={active ? `search-${active.id}` : undefined}
          aria-label={t('search_modal.ariaLabel')}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActiveIndex(0)
            listRef.current?.scrollTo({ top: 0 })
          }}
          onKeyDown={onKeyDown}
          placeholder={t('search_modal.placeholder')}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent py-4 text-base text-(--text-primary) placeholder:text-(--text-muted)"
        />
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-lg p-3 text-(--text-muted) transition-colors hover:bg-(--bg-card-hover) hover:text-(--text-primary)"
          aria-label={t('search_modal.closeAria')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Fixed height, so the window does not jump while typing. */}
      <div
        ref={listRef}
        id="search-results"
        role="listbox"
        aria-label={t('search_modal.ariaLabel')}
        className="scrollbar-theme h-[60dvh] overflow-y-auto overscroll-contain p-2 sm:h-[30rem] sm:max-h-[60dvh]"
      >
        {flat.length === 0 && (
          <p className="px-3 py-10 text-center text-sm text-(--text-muted)">
            {t('search_modal.noResults', { query: query.trim() })}
          </p>
        )}
        {groups.map((group) => (
          <div key={group.id} role="group" aria-label={group.title} className="mb-2 last:mb-0">
            <p className="px-3 pt-2 pb-1 text-sm text-(--text-muted)" aria-hidden>
              {group.title}
            </p>
            {group.results.map((result) => {
              const isActive = result.id === active?.id
              return (
                <div
                  key={result.id}
                  id={`search-${result.id}`}
                  role="option"
                  aria-selected={isActive}
                  onClick={() => select(result)}
                  onMouseMove={() => {
                    if (!isActive) setActiveIndex(flat.indexOf(result))
                  }}
                  className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${
                    isActive ? 'bg-(--accent)/15' : ''
                  }`}
                >
                  <result.icon
                    className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-(--accent)' : 'text-(--text-muted)'}`}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate text-(--text-primary)">{result.label}</span>
                  {result.meta && <span className="shrink-0 text-sm text-(--text-muted)">{result.meta}</span>}
                  {result.shortcut && (
                    <kbd className="hidden shrink-0 font-sans text-sm text-(--text-muted) lg:inline">
                      {result.shortcut}
                    </kbd>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <p className="hidden border-t border-(--border) px-5 py-2.5 text-sm text-(--text-muted) lg:block" aria-hidden>
        {t('search_modal.keyboardHint')}
      </p>
    </>
  )
}

/** Search window (Ctrl+K). */
export function GlobalSearch() {
  const { isOpen, close } = useGlobalSearch()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) inputRef.current?.focus()
  }, [isOpen])

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={close}
      maxWidth="max-w-xl"
      padding="p-0"
      zBackdrop={9996}
      zPanel={9997}
      backdropKey="global-search-backdrop"
      panelKey="global-search-panel"
    >
      <SearchPanel inputRef={inputRef} onClose={close} />
    </ModalShell>
  )
}
