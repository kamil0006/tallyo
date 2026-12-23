import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Pencil, Plus } from 'lucide-react'
import type { EventCategory } from '../../lib/eventCategories'
import { TextField } from '../learning/LearningFields'
import { LearningModal } from '../learning/LearningModal'
import { learningPrimaryBtnClass, learningSecondaryBtnClass } from '../learning/learningFormClasses'
import { EVENT_COLORS } from './calendarUtils'

type CategoryEditorProps = {
  category?: EventCategory
  takenNames: string[]
  onSave: (name: string, color: string) => void
  onDelete?: () => void
  onCancel: () => void
}

function CategoryEditor({ category, takenNames, onSave, onDelete, onCancel }: CategoryEditorProps) {
  const { t } = useTranslation('calendar')
  const [name, setName] = useState(category?.name ?? '')
  const [color, setColor] = useState(category?.color ?? EVENT_COLORS[0])
  const colors = category && !EVENT_COLORS.includes(category.color) ? [category.color, ...EVENT_COLORS] : EVENT_COLORS
  const taken = takenNames.includes(name.trim().toLowerCase())

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (name.trim() && !taken) onSave(name.trim(), color)
      }}
      className="space-y-4 p-4"
    >
      <TextField label={t('categories.name')} value={name} onChange={setName} required autoFocus />
      {taken && <p className="text-sm text-(--danger)">{t('categories.taken')}</p>}
      <div className="flex flex-wrap gap-1" role="group" aria-label={t('categories.color')}>
        {colors.map((c, i) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            aria-label={t('categories.colorNumber', { number: i + 1 })}
            aria-pressed={c === color}
            className="flex h-10 w-10 items-center justify-center"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full text-(--bg-dark)"
              style={{ backgroundColor: c }}
            >
              {c === color && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}
            </span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!name.trim() || taken} className={learningPrimaryBtnClass}>
          {category ? t('form.save') : t('form.add')}
        </button>
        <button type="button" onClick={onCancel} className={learningSecondaryBtnClass}>
          {t('form.cancel')}
        </button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="min-h-11 rounded-lg px-4 text-sm text-(--danger) transition-colors hover:bg-(--danger)/10 sm:ml-auto"
          >
            {t('form.delete')}
          </button>
        )}
      </div>
      {onDelete && <p className="text-sm text-(--text-muted)">{t('categories.deleteHint')}</p>}
    </form>
  )
}

type EventCategoriesProps = {
  categories: EventCategory[]
  onAdd: (name: string, color: string) => void
  onUpdate: (id: string, updates: { name: string; color: string }) => void
  onDelete: (id: string) => void
  onClose: () => void
}

export function EventCategories({ categories, onAdd, onUpdate, onDelete, onClose }: EventCategoriesProps) {
  const { t } = useTranslation('calendar')
  /** The category being edited, or "new". */
  const [editing, setEditing] = useState<string | null>(null)
  const done = () => setEditing(null)
  const namesExcept = (id?: string) => categories.filter((c) => c.id !== id).map((c) => c.name.toLowerCase())

  return (
    <LearningModal onClose={onClose} title={t('categories.title')} maxWidth="max-w-md">
      <ul className="divide-y divide-(--border) rounded-lg border border-(--border)">
        {categories.map((category) => (
          <li key={category.id}>
            {editing === category.id ? (
              <CategoryEditor
                category={category}
                takenNames={namesExcept(category.id)}
                onSave={(name, color) => {
                  onUpdate(category.id, { name, color })
                  done()
                }}
                onDelete={() => {
                  onDelete(category.id)
                  done()
                }}
                onCancel={done}
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditing(category.id)}
                aria-label={t('categories.editAria', { name: category.name })}
                className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-(--text-primary) transition-colors hover:bg-(--bg-card-hover)"
              >
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
                <span className="min-w-0 flex-1 truncate">{category.name}</span>
                <Pencil className="h-4 w-4 text-(--text-muted)" aria-hidden />
              </button>
            )}
          </li>
        ))}
        <li>
          {editing === 'new' ? (
            <CategoryEditor
              takenNames={namesExcept()}
              onSave={(name, color) => {
                onAdd(name, color)
                done()
              }}
              onCancel={done}
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditing('new')}
              className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-(--accent) transition-colors hover:bg-(--bg-card-hover)"
            >
              <Plus className="h-4 w-4" aria-hidden />
              {t('categories.add')}
            </button>
          )}
        </li>
      </ul>
    </LearningModal>
  )
}
