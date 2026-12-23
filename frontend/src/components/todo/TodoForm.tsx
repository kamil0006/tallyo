import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TodoCreatePayload } from '../../context/TodosContext'
import { shiftYmd } from '../../lib/localDate'
import {
  TODO_CATEGORIES,
  joinTodoText,
  localISODate,
  splitTodoText,
  type TodoCategory,
  type TodoPriority,
} from '../../lib/todoDomain'
import { ChoiceField, Field, FormActions, TextField } from '../learning/LearningFields'
import { LearningModal } from '../learning/LearningModal'
import { learningChipClass, learningFieldClass } from '../learning/learningFormClasses'

const PRIORITIES: TodoPriority[] = ['low', 'medium', 'high']

export type TodoFormData = Required<
  Pick<TodoCreatePayload, 'text' | 'dueDate' | 'dueTime' | 'priority' | 'category'>
>

type TodoFormProps = {
  /** Values to start from: an existing task, or what was typed in the quick field. */
  initial: TodoFormData
  isNew: boolean
  onSave: (data: TodoFormData) => void
  onClose: () => void
}

export function TodoForm({ initial, isNew, onSave, onClose }: TodoFormProps) {
  const { t } = useTranslation('todo')
  const [title, setTitle] = useState(() => splitTodoText(initial.text).title)
  const [details, setDetails] = useState(() => splitTodoText(initial.text).details)
  const [dueDate, setDueDate] = useState(initial.dueDate ?? '')
  const [dueTime, setDueTime] = useState(initial.dueTime ?? '')
  const [priority, setPriority] = useState<TodoPriority>(initial.priority)
  const [category, setCategory] = useState<TodoCategory>(initial.category)

  const today = localISODate()
  const presets = [
    [t('form.noDue'), ''],
    [t('form.today'), today],
    [t('form.tomorrow'), shiftYmd(today, 1)],
    [t('form.inAWeek'), shiftYmd(today, 7)],
  ]

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onSave({
      text: joinTodoText(title, details),
      // A time on its own means today.
      dueDate: dueDate || (dueTime ? today : null),
      dueTime: dueTime || null,
      priority,
      category,
    })
    onClose()
  }

  return (
    <LearningModal onClose={onClose} title={isNew ? t('form.addTitle') : t('form.editTitle')}>
      <form onSubmit={submit} className="space-y-4">
        <TextField label={t('form.name')} value={title} onChange={setTitle} required autoFocus />
        <div className="space-y-3">
          <p className="mb-2 text-sm text-(--text-muted)">{t('form.due')}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('form.due')}>
            {presets.map(([label, value]) => (
              <button
                key={label}
                type="button"
                aria-pressed={dueDate === value}
                onClick={() => {
                  setDueDate(value)
                  if (!value) setDueTime('')
                }}
                className={learningChipClass(dueDate === value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <TextField label={t('form.date')} type="date" value={dueDate} onChange={setDueDate} />
            <Field label={t('form.time')}>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className={learningFieldClass}
              />
            </Field>
          </div>
        </div>
        <ChoiceField
          label={t('form.priority')}
          value={priority}
          onChange={setPriority}
          options={PRIORITIES.map((p) => ({ value: p, label: t(`priorityLabel.${p}`) }))}
        />
        <ChoiceField
          label={t('form.area')}
          value={category}
          onChange={setCategory}
          options={TODO_CATEGORIES.map((c) => ({ value: c, label: t(`categoryLabel.${c}`) }))}
        />
        <Field label={t('form.details')}>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={5}
            placeholder={t('form.detailsPlaceholder')}
            className={learningFieldClass}
          />
        </Field>
        <FormActions
          submitLabel={isNew ? t('form.add') : t('form.save')}
          disabled={!title.trim()}
          onCancel={onClose}
        />
      </form>
    </LearningModal>
  )
}
