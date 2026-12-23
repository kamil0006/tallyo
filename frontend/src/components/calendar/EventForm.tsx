import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import type { DemoEvent, RecurrenceType, RecurrenceUnit } from '../../context/EventsContext'
import type { EventCategory } from '../../lib/eventCategories'
import { ChoiceField, Field, TextField } from '../learning/LearningFields'
import { LearningModal } from '../learning/LearningModal'
import { learningFieldClass, learningPrimaryBtnClass, learningSecondaryBtnClass } from '../learning/learningFormClasses'
import { NO_CATEGORY_COLOR } from './calendarUtils'

const RECURRENCES: RecurrenceType[] = ['none', 'daily', 'weekly', 'monthly', 'yearly', 'custom']
const UNITS: RecurrenceUnit[] = ['day', 'week', 'month', 'year']

export type EventFormData = Omit<DemoEvent, 'id' | 'sourceEventId'>

type EventFormProps = {
  /** An existing event; a new one only has its day. */
  initial: Partial<DemoEvent> & { date: string }
  categories: EventCategory[]
  onSave: (data: EventFormData) => void
  onDelete?: () => void
  onClose: () => void
}

function Dot({ color }: { color: string }) {
  return <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden />
}

export function EventForm({ initial, categories, onSave, onDelete, onClose }: EventFormProps) {
  const { t } = useTranslation('calendar')
  const isNew = !initial.id
  const [title, setTitle] = useState(initial.title ?? '')
  const [date, setDate] = useState(initial.date)
  const [time, setTime] = useState(initial.time ?? '')
  const [category, setCategory] = useState(() =>
    categories.some((c) => c.id === initial.category) ? initial.category! : ''
  )
  const [recurrence, setRecurrence] = useState<RecurrenceType>(initial.recurrenceType ?? 'none')
  const [interval, setInterval] = useState(String(initial.recurrenceInterval ?? 2))
  const [unit, setUnit] = useState<RecurrenceUnit>(initial.recurrenceUnit ?? 'week')
  const [until, setUntil] = useState(initial.recurrenceUntil ?? '')
  const [notes, setNotes] = useState(initial.notes ?? '')

  const wasRepeating = !isNew && !!initial.recurrenceType && initial.recurrenceType !== 'none'
  const repeats = recurrence !== 'none'
  const custom = recurrence === 'custom'

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !date) return
    onSave({
      title: title.trim(),
      date,
      time: time || undefined,
      category: category || undefined,
      color: categories.find((c) => c.id === category)?.color,
      notes: notes.trim() || undefined,
      recurrenceType: repeats ? recurrence : undefined,
      recurrenceInterval: custom ? Math.max(1, Number.parseInt(interval, 10) || 1) : undefined,
      recurrenceUnit: custom ? unit : undefined,
      recurrenceUntil: repeats && until ? until : undefined,
    })
    onClose()
  }

  const withDot = (color: string, name: string) => (
    <span className="flex items-center gap-2">
      <Dot color={color} />
      {name}
    </span>
  )

  return (
    <LearningModal onClose={onClose} title={isNew ? t('form.addTitle') : t('form.editTitle')}>
      <form onSubmit={submit} className="space-y-4">
        {wasRepeating && <p className="text-sm text-(--text-muted)">{t('form.seriesHint')}</p>}
        <TextField label={t('form.name')} value={title} onChange={setTitle} required autoFocus />
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label={repeats ? t('form.startDate') : t('form.date')}
            type="date"
            value={date}
            onChange={setDate}
            required
          />
          <Field label={t('form.time')}>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={learningFieldClass} />
          </Field>
        </div>
        <ChoiceField
          label={t('form.category')}
          value={category}
          onChange={setCategory}
          options={[
            ...categories.map((c) => ({ value: c.id, label: withDot(c.color, c.name) })),
            { value: '', label: withDot(NO_CATEGORY_COLOR, t('noCategory')) },
          ]}
        />
        <ChoiceField
          label={t('form.repeat')}
          value={recurrence}
          onChange={setRecurrence}
          options={RECURRENCES.map((r) => ({ value: r, label: t(`form.recurrence.${r}`) }))}
        />
        {custom && (
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('form.every')}>
              <input
                type="number"
                min={1}
                max={365}
                required
                value={interval}
                onChange={(e) => setInterval(e.target.value)}
                className={learningFieldClass}
              />
            </Field>
            <Field label={t('form.unit')}>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as RecurrenceUnit)}
                className={learningFieldClass}
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {t(`form.units.${u}`)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        {repeats && (
          <Field label={t('form.until')}>
            <input
              type="date"
              value={until}
              min={date}
              max="9999-12-31"
              onChange={(e) => setUntil(e.target.value)}
              className={learningFieldClass}
            />
          </Field>
        )}
        <Field label={t('form.notes')}>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            maxLength={5000}
            className={learningFieldClass}
          />
        </Field>
        <div className="flex gap-2 pt-2 max-sm:flex-col">
          <button type="submit" disabled={!title.trim()} className={learningPrimaryBtnClass}>
            {isNew ? t('form.add') : t('form.save')}
          </button>
          <button type="button" onClick={onClose} className={learningSecondaryBtnClass}>
            {t('form.cancel')}
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={() => {
                onDelete()
                onClose()
              }}
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm text-(--danger) transition-colors hover:bg-(--danger)/10 sm:ml-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              {wasRepeating ? t('form.deleteSeries') : t('form.delete')}
            </button>
          )}
        </div>
      </form>
    </LearningModal>
  )
}
