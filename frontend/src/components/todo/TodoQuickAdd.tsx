import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { formatTodoDueSummary } from '../../lib/todoDomain'
import { parseQuickTodoInput, type QuickParsedTodo } from '../../lib/todoQuickParse'
import { useTodoDueLabels } from '../../lib/useTodoDueLabels'
import { learningFieldClass, learningPrimaryBtnClass } from '../learning/learningFormClasses'

type TodoQuickAddProps = {
  onAdd: (todo: QuickParsedTodo) => void
  /** Opens the full form with what has been typed so far. */
  onMoreOptions?: (todo: QuickParsedTodo) => void
  autoFocus?: boolean
}

/** One-line task entry that shows which date, area and importance it read from the text. */
export function TodoQuickAdd({ onAdd, onMoreOptions, autoFocus }: TodoQuickAddProps) {
  const { t } = useTranslation('todo')
  const dueLabels = useTodoDueLabels()
  const [value, setValue] = useState('')
  const parsed = parseQuickTodoInput(value)

  const recognised = [
    parsed.dueDate && formatTodoDueSummary(parsed.dueDate, parsed.dueTime, dueLabels),
    parsed.category !== 'inne' && t(`categoryLabel.${parsed.category}`),
    parsed.priority === 'high' && t('highPriority'),
  ].filter(Boolean)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!parsed.text) return
        onAdd(parsed)
        setValue('')
      }}
    >
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label={t('quickAdd.label')}
          placeholder={t('quickAdd.placeholder')}
          autoFocus={autoFocus}
          className={`${learningFieldClass} min-w-0`}
        />
        <button type="submit" disabled={!parsed.text} className={`${learningPrimaryBtnClass} shrink-0`}>
          <Plus className="h-4 w-4" aria-hidden />
          {t('quickAdd.submit')}
        </button>
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 text-sm text-(--text-muted)">
        <p className="py-1.5" aria-live="polite">
          {recognised.length > 0 ? (
            <span className="text-(--accent)">{recognised.join(' · ')}</span>
          ) : (
            t('quickAdd.hint')
          )}
        </p>
        {onMoreOptions && (
          <button
            type="button"
            onClick={() => {
              onMoreOptions(parsed)
              setValue('')
            }}
            className="py-1.5 text-(--accent) hover:underline"
          >
            {t('quickAdd.moreOptions')}
          </button>
        )}
      </div>
    </form>
  )
}
