import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { LearningEmpty, LearningGroup } from '../components/learning/LearningList'
import { useUndoDelete } from '../components/learning/UndoToast'
import { learningChipClass } from '../components/learning/learningFormClasses'
import { SimplePageSkeleton } from '../components/skeletons'
import { LegacyNotesNotice } from '../components/todo/LegacyNotesNotice'
import { TodoForm, type TodoFormData } from '../components/todo/TodoForm'
import { TodoQuickAdd } from '../components/todo/TodoQuickAdd'
import { TodoRow } from '../components/todo/TodoRow'
import { useAuth } from '../context/AuthContext'
import { useTodos, type TodoItem } from '../context/TodosContext'
import { TODO_CATEGORIES, groupTodos, isArchivedTodo, todoTitle, type TodoCategory } from '../lib/todoDomain'

export function Todo() {
  const { t } = useTranslation('todo')
  const { isDemoMode } = useAuth()
  const { todos, addTodo, updateTodo, toggleTodo, removeTodo, clearCompletedTodos, loading } = useTodos()
  const [filter, setFilter] = useState<TodoCategory | 'all'>('all')
  /** Open form: an existing task has an id, a new one does not. */
  const [form, setForm] = useState<{ id?: string; initial: TodoFormData } | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const { pendingId, toast, scheduleDelete } = useUndoDelete<TodoItem>(removeTodo)

  const visible = useMemo(() => todos.filter((todo) => todo.id !== pendingId && !isArchivedTodo(todo)), [todos, pendingId])
  const all = useMemo(() => groupTodos(visible), [visible])

  if (loading) {
    return <SimplePageSkeleton titleWidth="w-32" />
  }

  const usedCategories = TODO_CATEGORIES.filter((c) => visible.some((todo) => !todo.done && todo.category === c))
  const activeFilter = filter !== 'all' && usedCategories.includes(filter) ? filter : 'all'
  const groups = activeFilter === 'all' ? all : groupTodos(visible.filter((todo) => todo.category === activeFilter))
  const forToday = all.overdue.length + all.today.length

  const renderTodo = (todo: TodoItem) => (
    <TodoRow
      key={todo.id}
      todo={todo}
      onToggle={() => toggleTodo(todo.id, !todo.done)}
      onEdit={() => setForm({ id: todo.id, initial: todo })}
      onDelete={() => scheduleDelete(todo, todoTitle(todo))}
    />
  )

  const save = ({ text, dueDate, dueTime, priority, category }: TodoFormData) => {
    const data = { text, dueDate, dueTime, priority, category }
    if (form?.id) updateTodo(form.id, data)
    else addTodo(data)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-(--text-primary) sm:text-3xl">To-do</h1>
        <p className="mt-1 text-base text-(--text-muted)">
          {forToday > 0 ? t('summary', { count: forToday }) : t('summaryNone')}
          {isDemoMode && ` · ${t('demoLabel')}`}
        </p>
      </div>

      <LegacyNotesNotice />

      <TodoQuickAdd onAdd={addTodo} onMoreOptions={(initial) => setForm({ initial })} />

      {usedCategories.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('filterAria')}>
          {(['all', ...usedCategories] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={activeFilter === c}
              onClick={() => setFilter(c)}
              className={learningChipClass(activeFilter === c)}
            >
              {c === 'all' ? t('filterAll') : t(`categoryLabel.${c}`)}
            </button>
          ))}
        </div>
      )}

      {usedCategories.length === 0 && <LearningEmpty>{t('empty')}</LearningEmpty>}
      {(['overdue', 'today', 'upcoming', 'none'] as const).map((group) => (
        <LearningGroup key={group} title={t(`groups.${group}`)} items={groups[group]} renderItem={renderTodo} />
      ))}
      <LearningGroup
        title={t('groups.done')}
        items={groups.done}
        renderItem={renderTodo}
        collapsed
        footer={
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="py-2 text-sm text-(--text-muted) hover:text-(--danger) hover:underline"
          >
            {t('clearCompleted')}
          </button>
        }
      />

      {form && (
        <TodoForm initial={form.initial} isNew={!form.id} onSave={save} onClose={() => setForm(null)} />
      )}
      <ConfirmDialog
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={clearCompletedTodos}
        title={t('clearCompletedConfirm.title')}
        description={t('clearCompletedConfirm.description')}
        variant="danger"
        confirmLabel={t('clearCompletedConfirm.confirmLabel')}
      />
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
