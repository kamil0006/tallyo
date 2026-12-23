import { useState } from 'react'
import { Check, Minus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { HabitItem } from '../../context/HabitsContext'
import { formatNumberPl } from '../../lib/currency'
import { checkInFillPercent, checkInForDay, habitDayIsDone, hexAlpha, isMeasurableHabit } from '../../lib/habitUtils'
import { todayYmd } from '../../lib/localDate'

type HabitCheckButtonProps = {
  habit: HabitItem
  accentHex: string
  /** Marks today done or clears it, without opening the entry. */
  onToggle: () => Promise<void>
  onOpenEntry: () => void
}

/** Today's circle: ticks a simple habit off, opens the entry of one with a number or a note. */
export function HabitCheckButton({ habit, accentHex, onToggle, onOpenEntry }: HabitCheckButtonProps) {
  const { t } = useTranslation('habits')
  const [saving, setSaving] = useState(false)

  const today = todayYmd()
  const measurable = isMeasurableHabit(habit)
  const todayCheckIn = checkInForDay(habit, today)
  const doneToday = habitDayIsDone(habit, today)
  const todayStatus = todayCheckIn?.status
  const todayFill = todayStatus === 'done' ? checkInFillPercent(habit, todayCheckIn?.value) : 0
  const TodayIcon = todayStatus === 'missed' ? X : todayStatus === 'skipped' ? Minus : Check

  // One tap must never lose data: numbers, notes and other statuses go through the entry.
  const opensEntry = measurable || !!todayCheckIn?.note || (!!todayStatus && todayStatus !== 'done')

  const handleToday = async () => {
    if (opensEntry) {
      onOpenEntry()
      return
    }
    setSaving(true)
    await onToggle()
    setSaving(false)
  }

  return (
    <button
      type="button"
      onClick={handleToday}
      disabled={saving}
      aria-pressed={opensEntry ? undefined : doneToday}
      aria-label={t(
        opensEntry ? 'today.openEntryAria' : doneToday ? 'today.unmarkAria' : 'today.markAria',
        { name: habit.name }
      )}
      className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 transition-colors hover:bg-(--bg-card-hover)"
      style={{ borderColor: hexAlpha(accentHex, todayCheckIn ? 1 : 0.5) }}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 transition-[height] duration-200 motion-reduce:transition-none"
        style={{ height: `${todayFill}%`, backgroundColor: accentHex }}
      />
      {measurable && !doneToday && (!todayStatus || todayStatus === 'done') ? (
        <span className="relative text-xs font-semibold tabular-nums text-(--text-primary)">
          {todayCheckIn?.value != null ? formatNumberPl(todayCheckIn.value) : '+'}
        </span>
      ) : (
        <TodayIcon
          aria-hidden
          strokeWidth={3}
          className={`relative h-5 w-5 ${
            doneToday
              ? 'text-(--bg-dark)'
              : todayStatus
                ? 'text-(--text-primary)'
                : 'text-(--text-muted) opacity-40'
          }`}
        />
      )}
    </button>
  )
}
