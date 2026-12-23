import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import type { TodoItem } from '../../context/TodosContext'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import { formatTodoDueSummary, splitTodoText, todoDateStatus } from '../../lib/todoDomain'
import { useTodoDueLabels } from '../../lib/useTodoDueLabels'
import { SafeExternalLink } from '../SafeExternalLink'
import { TodoCheckButton } from './TodoCheckButton'

const URL_PATTERN = /(https?:\/\/[^\s)]+)/

/** Text with its web addresses turned into links. */
function LinkedText({ text }: { text: string }) {
  return text.split(URL_PATTERN).map((part, i) =>
    URL_PATTERN.test(part) ? (
      <SafeExternalLink key={i} href={part} className="text-(--accent) [overflow-wrap:anywhere] hover:underline">
        {part}
      </SafeExternalLink>
    ) : (
      part
    )
  )
}

type TodoRowProps = {
  todo: TodoItem
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}

export function TodoRow({ todo, onToggle, onEdit, onDelete }: TodoRowProps) {
  const { t } = useTranslation('todo')
  const dueLabels = useTodoDueLabels()
  const { title, details } = splitTodoText(todo.text)
  const status = todoDateStatus(todo.dueDate)

  // The group heading already says "today" or "no due date".
  const due = status === 'none' ? null : status === 'today' && !todo.done ? todo.dueTime : formatTodoDueSummary(todo.dueDate, todo.dueTime, dueLabels)
  const category = todo.category !== 'inne' && t(`categoryLabel.${todo.category}`)

  return (
    <li className="flex items-start gap-1 px-2 py-1.5">
      <TodoCheckButton done={todo.done} name={title} onToggle={onToggle} />
      <div className="min-w-0 flex-1 py-2.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={t('editAria', { name: title })}
            className={`line-clamp-3 text-left [overflow-wrap:anywhere] hover:text-(--accent) ${
              todo.done ? 'text-(--text-muted) line-through' : 'font-medium text-(--text-primary)'
            }`}
          >
            {capitalizeFirstPl(title)}
          </button>
          {todo.priority === 'high' && !todo.done && (
            <span className="rounded-md bg-(--warning)/15 px-2 py-0.5 text-xs text-(--warning)">
              {t('highPriority')}
            </span>
          )}
        </div>
        {(due || category) && (
          <p className="mt-0.5 text-sm text-(--text-muted)">
            {due && <span className={status === 'overdue' && !todo.done ? 'text-(--danger)' : ''}>{due}</span>}
            {due && category && ' · '}
            {category}
          </p>
        )}
        {details && !todo.done && (
          <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-(--text-muted)">
            <LinkedText text={details} />
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onDelete}
        aria-label={t('deleteAria', { name: title })}
        className="shrink-0 rounded-lg p-3.5 text-(--text-muted) transition-colors hover:bg-(--bg-card-hover) hover:text-(--danger)"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  )
}
