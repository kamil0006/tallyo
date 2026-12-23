import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import type { HabitItem } from '../../context/HabitsContext'
import type { HabitCheckInStatus } from '../../lib/api/habitsApi'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { useIsMobile } from '../../hooks/useIsMobile'
import { ModalShell } from '../ModalShell'
import {
  CHECK_IN_STATUS_ORDER,
  checkInForDay,
  checkInStatusLabel,
  hexAlpha,
  isMeasurableHabit,
  parseGoalNumber,
  sanitizeGoalNumber,
} from '../../lib/habitUtils'
import { activeDateLocale, parseLocalYmd } from '../../lib/localDate'

function formatHabitEditorDate(date: string): string {
  return parseLocalYmd(date).toLocaleDateString(activeDateLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Entry for a single day. Mount with a key per habit and date — the fields are read once. */
export function HabitDayEditor({
  habit,
  date,
  accentHex,
  onSave,
  onRemove,
  onClose,
}: {
  habit: HabitItem
  date: string
  accentHex: string
  onSave: (
    value: number | null,
    extras: { status: HabitCheckInStatus; note: string | null }
  ) => Promise<boolean>
  onRemove: () => void
  onClose: () => void
}) {
  const { t } = useTranslation('habits')
  const isMobile = useIsMobile()
  useEscapeKey(onClose)
  const measurable = isMeasurableHabit(habit)
  const checkIn = checkInForDay(habit, date)
  const [valueRaw, setValueRaw] = useState(() =>
    checkIn?.value != null && checkIn.value > 0 ? String(checkIn.value) : ''
  )
  const [status, setStatus] = useState<HabitCheckInStatus>(checkIn?.status ?? 'done')
  const [note, setNote] = useState(checkIn?.note ?? '')

  const handleSave = async () => {
    const n = parseGoalNumber(valueRaw)
    if (measurable && status === 'done' && (Number.isNaN(n) || n <= 0)) return
    const ok = await onSave(measurable ? n : null, {
      status,
      note: note.trim() || null,
    })
    if (ok) onClose()
  }

  const editorBody = (
    <>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-(--text-primary)">{habit.name}</h2>
          <p className="text-sm text-(--text-muted)">{formatHabitEditorDate(date)}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 -mt-1 shrink-0 rounded-lg p-2.5 text-(--text-muted) hover:bg-(--bg-card-hover) hover:text-(--text-primary)"
          aria-label={t('dayEditor.close')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label
            htmlFor={`day-status-${habit.id}-${date}`}
            className="mb-2 block text-base text-(--text-muted)"
          >
            {t('dayEditor.dayStatusLabel')}
          </label>
          <div
            id={`day-status-${habit.id}-${date}`}
            className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap"
            role="radiogroup"
            aria-label={t('dayEditor.dayStatusLabel')}
          >
            {CHECK_IN_STATUS_ORDER.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={status === value}
                onClick={() => setStatus(value)}
                className={`rounded-lg border px-4 py-3 text-base transition-colors sm:px-3 sm:py-1.5 ${
                  status === value
                    ? 'border-(--accent)/50 bg-(--accent)/15 text-(--accent)'
                    : 'border-(--border) text-(--text-muted) hover:bg-(--bg-card)'
                } ${isMobile ? 'w-full text-left' : ''}`}
              >
                {checkInStatusLabel(t, value)}
              </button>
            ))}
          </div>
        </div>

        {measurable && (
          <div>
            <label
              htmlFor={`day-value-${habit.id}-${date}`}
              className="mb-2 block text-base text-(--text-muted)"
            >
              {t('dayEditor.valueLabel')}{habit.unit ? ` (${habit.unit})` : ''}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <input
                id={`day-value-${habit.id}-${date}`}
                type="text"
                inputMode="decimal"
                value={valueRaw}
                onChange={(e) => setValueRaw(sanitizeGoalNumber(e.target.value))}
                className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25 sm:max-w-xs"
              />
              {habit.targetPerDay != null && habit.targetPerDay > 0 && (
                <button
                  type="button"
                  onClick={() => setValueRaw(String(habit.targetPerDay))}
                  className="w-full rounded-lg border border-(--border) px-3 py-2.5 text-base text-(--text-muted) hover:bg-(--bg-card) hover:text-(--text-primary) sm:w-auto sm:py-2"
                >
                  {t('dayEditor.useTargetButton')}
                </button>
              )}
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor={`day-note-${habit.id}-${date}`}
            className="mb-2 block text-base text-(--text-muted)"
          >
            {t('dayEditor.noteLabel')}
          </label>
          <textarea
            id={`day-note-${habit.id}-${date}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={isMobile ? 2 : 3}
            className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
            placeholder={t('dayEditor.notePlaceholder')}
          />
        </div>
      </div>

      <div className="mt-6 space-y-2 border-t border-(--border)/60 pt-4 sm:mt-4 sm:flex sm:flex-wrap sm:gap-2 sm:space-y-0">
        <button
          type="button"
          onClick={handleSave}
          className="w-full rounded-lg border px-4 py-3 text-base hover:opacity-90 sm:w-auto sm:py-2"
          style={{
            borderColor: hexAlpha(accentHex, 0.45),
            backgroundColor: hexAlpha(accentHex, 0.14),
            color: accentHex,
          }}
        >
          {t('dayEditor.save')}
        </button>
        {checkIn && (
          <button
            type="button"
            onClick={onRemove}
            className="w-full rounded-lg border border-(--border) px-4 py-2.5 text-base text-(--text-muted) hover:bg-(--bg-card-hover) sm:w-auto sm:py-2"
          >
            {t('dayEditor.removeDay')}
          </button>
        )}
      </div>
    </>
  )

  return (
    <ModalShell isOpen onClose={onClose} maxWidth="max-w-lg" padding="px-4 pt-2 pb-4 sm:p-6">
      {editorBody}
    </ModalShell>
  )
}
