import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import type { HabitItem } from '../../context/HabitsContext'
import type { HabitScheduleType, HabitUpsertPayload } from '../../lib/api/habitsApi'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { useIsMobile } from '../../hooks/useIsMobile'
import { ModalShell } from '../ModalShell'
import {
  HABIT_ACCENT_PRESETS,
  SCHEDULE_TYPE_ORDER,
  buildHabitSchedulePayload,
  habitAccentLabel,
  hexAlpha,
  parseGoalNumber,
  sanitizeGoalNumber,
  scheduleTypeLabel,
  weekdayShortLabels,
} from '../../lib/habitUtils'

const numberToRaw = (n: number | null | undefined) => (n != null ? String(n) : '')

type HabitFormProps = {
  /** Edited habit; omit to create a new one. */
  habit?: HabitItem
  initialColor: string
  onSubmit: (name: string, data: HabitUpsertPayload) => void
  onCancel: () => void
}

export function HabitForm({ habit, initialColor, onSubmit, onCancel }: HabitFormProps) {
  const { t, i18n } = useTranslation('habits')
  const isMobile = useIsMobile()
  useEscapeKey(onCancel)
  const [name, setName] = useState(habit?.name ?? '')
  const [unit, setUnit] = useState(habit?.unit ?? '')
  const [targetRaw, setTargetRaw] = useState(() => numberToRaw(habit?.targetPerDay))
  const [category, setCategory] = useState(habit?.category ?? '')
  const [scheduleType, setScheduleType] = useState<HabitScheduleType>(habit?.scheduleType ?? 'daily')
  const [scheduleDays, setScheduleDays] = useState<number[]>(habit?.scheduleDays ?? [])
  const [weeklyTargetRaw, setWeeklyTargetRaw] = useState(() => numberToRaw(habit?.weeklyTarget))
  const [monthlyTargetRaw, setMonthlyTargetRaw] = useState(() => numberToRaw(habit?.monthlyTarget))
  const [accentHex, setPickedColor] = useState<string>(initialColor)
  const weekdayShort = weekdayShortLabels(i18n.language)

  const toggleDay = (day: number) =>
    setScheduleDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    )

  const submit = () => {
    if (!name.trim()) return
    const target = parseGoalNumber(targetRaw)
    onSubmit(name.trim(), {
      unit: unit.trim() || null,
      targetPerDay: target > 0 ? target : null,
      category: category.trim() || null,
      color: accentHex,
      ...buildHabitSchedulePayload(scheduleType, scheduleDays, weeklyTargetRaw, monthlyTargetRaw),
    })
  }

  const formFields = (
    <div className="space-y-4">
      <div>
        <label htmlFor="habit-name" className="mb-2 block text-base text-(--text-muted)">
          {t('form.nameLabel')}
        </label>
        <input
          id="habit-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit()
          }}
          className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
          autoFocus={!isMobile}
          placeholder={t('form.namePlaceholder')}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="habit-category" className="mb-2 block text-base text-(--text-muted)">
            {t('form.categoryLabel')}
          </label>
          <input
            id="habit-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
            placeholder={t('form.categoryPlaceholder')}
          />
        </div>
        <div>
          <label htmlFor="habit-schedule" className="mb-2 block text-base text-(--text-muted)">
            {t('form.scheduleLabel')}
          </label>
          <select
            id="habit-schedule"
            value={scheduleType}
            onChange={(e) => setScheduleType(e.target.value as HabitScheduleType)}
            className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
          >
            {SCHEDULE_TYPE_ORDER.map((value) => (
              <option key={value} value={value}>
                {scheduleTypeLabel(t, value)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {scheduleType === 'weekdays' && (
        <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
          {weekdayShort.map((day, i) => (
            <button
              key={day}
              type="button"
              onClick={() => toggleDay(i)}
              className={`rounded-lg border px-2 py-2.5 text-base sm:px-3 sm:py-2 ${
                scheduleDays.includes(i)
                  ? 'border-(--accent)/50 bg-(--accent)/15 text-(--accent)'
                  : 'border-(--border) text-(--text-muted)'
              }`}
            >
              {day}
            </button>
          ))}
        </div>
      )}
      {scheduleType === 'weekly' && (
        <div>
          <label htmlFor="habit-weekly" className="mb-2 block text-base text-(--text-muted)">
            {t('form.weeklyCountLabel')}
          </label>
          <input
            id="habit-weekly"
            type="text"
            inputMode="numeric"
            value={weeklyTargetRaw}
            onChange={(e) => setWeeklyTargetRaw(sanitizeGoalNumber(e.target.value))}
            className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) sm:max-w-xs"
            placeholder={t('form.weeklyCountPlaceholder')}
          />
        </div>
      )}
      {scheduleType === 'monthly' && (
        <div>
          <label htmlFor="habit-monthly" className="mb-2 block text-base text-(--text-muted)">
            {t('form.monthlyCountLabel')}
          </label>
          <input
            id="habit-monthly"
            type="text"
            inputMode="numeric"
            value={monthlyTargetRaw}
            onChange={(e) => setMonthlyTargetRaw(sanitizeGoalNumber(e.target.value))}
            className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) sm:max-w-xs"
            placeholder={t('form.monthlyCountPlaceholder')}
          />
        </div>
      )}
      <div>
        <p className="mb-2 text-base font-medium text-(--text-primary)">{t('form.measurableTitle')}</p>
        <p className="mb-3 text-base text-(--text-muted)">{t('form.measurableHint')}</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="habit-unit" className="mb-2 block text-base text-(--text-muted)">
              {t('form.unitLabel')}
            </label>
            <input
              id="habit-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
              placeholder={t('form.unitPlaceholder')}
            />
          </div>
          <div>
            <label htmlFor="habit-target" className="mb-2 block text-base text-(--text-muted)">
              {t('form.targetLabel')}
            </label>
            <input
              id="habit-target"
              type="text"
              inputMode="decimal"
              value={targetRaw}
              onChange={(e) => setTargetRaw(sanitizeGoalNumber(e.target.value))}
              className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
              placeholder={t('form.targetPlaceholder')}
            />
          </div>
        </div>
      </div>
      <div>
        <p className="mb-2 text-base text-(--text-muted)">{t('form.colorLabel')}</p>
        <div className="flex flex-wrap gap-2.5 sm:gap-2" role="group" aria-label={t('form.colorGroupAriaEdit')}>
          {HABIT_ACCENT_PRESETS.map((p) => {
            const selected = accentHex === p.hex
            const label = habitAccentLabel(t, p.id)
            return (
              <button
                key={p.id}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={selected}
                onClick={() => setPickedColor(p.hex)}
                className={`h-9 w-9 shrink-0 rounded-full border-2 transition-transform sm:h-7 sm:w-7 ${
                  selected
                    ? 'scale-105 ring-2 ring-(--text-primary) ring-offset-2 ring-offset-(--bg-card)'
                    : 'border-(--border) hover:scale-105'
                }`}
                style={{ backgroundColor: p.hex }}
              />
            )
          })}
        </div>
      </div>
      <div className="space-y-2 border-t border-(--border)/60 pt-4 sm:flex sm:flex-wrap sm:gap-2 sm:space-y-0">
        <button
          type="button"
          onClick={submit}
          className="flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-3 text-base hover:opacity-90 sm:w-auto sm:py-2"
          style={{
            borderColor: hexAlpha(accentHex, 0.45),
            backgroundColor: hexAlpha(accentHex, 0.14),
            color: accentHex,
          }}
        >
          {habit ? t('form.submitSave') : t('form.submitAdd')}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-(--border) px-4 py-2.5 text-base text-(--text-muted) hover:bg-(--bg-card) sm:w-auto sm:py-2"
        >
          {t('form.cancel')}
        </button>
      </div>
    </div>
  )

  return (
    <ModalShell isOpen onClose={onCancel} maxWidth="max-w-lg" padding="px-4 pt-2 pb-4 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold text-(--text-primary)">
          {habit ? t('form.editTitle') : t('form.newTitle')}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="-mr-2 -mt-1 shrink-0 rounded-lg p-2.5 text-(--text-muted) hover:bg-(--bg-card-hover) hover:text-(--text-primary)"
          aria-label={t('form.closeAria')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {formFields}
    </ModalShell>
  )
}
