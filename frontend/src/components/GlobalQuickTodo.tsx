import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { ModalShell } from './ModalShell'
import { TodoQuickAdd } from './todo/TodoQuickAdd'
import { useQuickAdd } from '../context/QuickAddContext'
import { useTodos } from '../context/TodosContext'

/** Adds a task from any page (Ctrl+Shift+L). */
export function GlobalQuickTodo() {
  const { t } = useTranslation('todo')
  const { quickTodoOpen, closeQuickTodo } = useQuickAdd()
  const { addTodo } = useTodos()

  return (
    <ModalShell
      isOpen={quickTodoOpen}
      onClose={closeQuickTodo}
      maxWidth="max-w-lg"
      backdropKey="todo-quick-backdrop"
      panelKey="todo-quick-panel"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-(--text-primary)">{t('quickAdd.label')}</h2>
        <button
          type="button"
          onClick={closeQuickTodo}
          className="rounded-lg p-2 text-(--text-muted) transition-colors hover:bg-(--bg-card-hover) hover:text-(--text-primary)"
          aria-label={t('quickAdd.closeAria')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <TodoQuickAdd
        autoFocus
        onAdd={(todo) => {
          addTodo(todo)
          closeQuickTodo()
        }}
      />
    </ModalShell>
  )
}
