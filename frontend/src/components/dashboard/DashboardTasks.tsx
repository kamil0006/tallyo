import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useTodos } from '../../context/TodosContext'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import { formatTodoDueSummary, groupTodos, isArchivedTodo, todoDateStatus, todoTitle } from '../../lib/todoDomain'
import { useTodoDueLabels } from '../../lib/useTodoDueLabels'
import { financeListClass } from '../finance/FinanceRow'
import { SectionTitle } from '../SectionTitle'
import { TodoCheckButton } from '../todo/TodoCheckButton'
import { DashboardEmpty, DashboardListSkeleton, dashboardRowClass } from './DashboardParts'

const LIMIT = 5

/** Open tasks, the most urgent first. */
export function DashboardTasks() {
  const { t } = useTranslation('dashboard')
  const { todos, toggleTodo, loading } = useTodos()
  const dueLabels = useTodoDueLabels()
  /** Ticked off here: they stay in place, crossed out, so a slip can be taken back. */
  const [ticked, setTicked] = useState<string[]>([])

  const { shown, open } = useMemo(() => {
    const active = todos.filter((todo) => !isArchivedTodo(todo))
    const byId = new Map(active.map((todo) => [todo.id, todo]))
    // Grouped as if still open, in the order of the To-do page.
    const groups = groupTodos(
      active.filter((todo) => !todo.done || ticked.includes(todo.id)).map((todo) => ({ ...todo, done: false }))
    )
    const listed = [...groups.overdue, ...groups.today, ...groups.upcoming, ...groups.none]
    return { shown: listed.slice(0, LIMIT).map((todo) => byId.get(todo.id) ?? todo), open: active.filter((todo) => !todo.done).length }
  }, [todos, ticked])

  return (
    <section>
      <SectionTitle to="/todo" linkLabel={open > LIMIT ? t('allTasksCount', { count: open }) : t('allTasks')}>
        {t('tasks')}
      </SectionTitle>
      {loading ? (
        <DashboardListSkeleton />
      ) : shown.length === 0 ? (
        <DashboardEmpty>{t('noTasks')}</DashboardEmpty>
      ) : (
        <ul className={financeListClass}>
          {shown.map((todo) => {
            const name = todoTitle(todo)
            const overdue = !todo.done && todoDateStatus(todo.dueDate) === 'overdue'
            const due = (todo.dueDate || todo.dueTime) && formatTodoDueSummary(todo.dueDate, todo.dueTime, dueLabels)
            return (
              <li key={todo.id} className={`flex items-center gap-1 px-2 py-1 ${dashboardRowClass}`}>
                <TodoCheckButton
                  done={todo.done}
                  name={name}
                  onToggle={() => {
                    setTicked((ids) => (ids.includes(todo.id) ? ids : [...ids, todo.id]))
                    toggleTodo(todo.id, !todo.done)
                  }}
                />
                <Link to="/todo" className="group min-w-0 flex-1 py-2 pr-2">
                  <span
                    className={`line-clamp-2 [overflow-wrap:anywhere] group-hover:text-(--accent) ${
                      todo.done ? 'text-(--text-muted) line-through' : 'text-(--text-primary)'
                    }`}
                  >
                    {capitalizeFirstPl(name)}
                  </span>
                  {due && (
                    <span className={`mt-0.5 block text-sm ${overdue ? 'text-(--danger)' : 'text-(--text-muted)'}`}>
                      {overdue ? `${t('overdue')} · ${due}` : due}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
