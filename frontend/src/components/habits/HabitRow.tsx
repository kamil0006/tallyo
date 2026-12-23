import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { ChevronDown, Flame, Trash2, Undo2 } from 'lucide-react'
import type { HabitItem } from '../../context/HabitsContext'
import { formatNumberPl } from '../../lib/currency'
import {
  checkInForDay,
  checkInStatusLabel,
  computeHabitWindowStats,
  checkInFillPercent,
  formatHabitSchedule,
  getCurrentStreak,
  getPeriodProgress,
  hexAlpha,
  lastDays,
  pluralDays,
  weekdayShortLabels,
} from '../../lib/habitUtils'
import { parseLocalYmd, todayYmd } from '../../lib/localDate'
import { HabitCheckButton } from './HabitCheckButton'
import { HabitDetails } from './HabitDetails'

const MISSED_COLOR = '#f87171'
const SKIPPED_COLOR = '#94a3b8'

type HabitRowProps = {
  habit: HabitItem
  accentHex: string
  expanded: boolean
  onToggleExpanded: () => void
  /** Marks today done or clears it, without opening the entry. */
  onToggleToday: () => Promise<void>
  onSelectDay: (date: string) => void
  onEdit: () => void
  onArchive: () => void
  onRestore: () => void
  onDelete: () => void
}

function dayTitle(date: string, parts: (string | null | undefined)[]): string {
  return [date, ...parts].filter(Boolean).join(' — ')
}

export function HabitRow({
  habit,
  accentHex,
  expanded,
  onToggleExpanded,
  onToggleToday,
  onSelectDay,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: HabitRowProps) {
  const { t, i18n } = useTranslation('habits')
  const reduceMotion = useReducedMotion()

  const today = todayYmd()
  const isArchived = !!habit.archivedAt
  const streak = getCurrentStreak(habit)
  const progress = getPeriodProgress(habit)
  const stats30 = computeHabitWindowStats(habit, 30)
  const letters = weekdayShortLabels(i18n.language)

  const meta = [
    habit.category,
    formatHabitSchedule(t, i18n.language, habit),
    habit.targetPerDay != null
      ? t('habitsCard.dailyTargetLabel', { value: habit.targetPerDay, unit: habit.unit ?? '' })
      : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <li className="rounded-lg border border-(--border) bg-(--bg-card)">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3 p-3 sm:flex-nowrap sm:gap-x-5 sm:px-4">
        {!isArchived && (
          <HabitCheckButton
            habit={habit}
            accentHex={accentHex}
            onToggle={onToggleToday}
            onOpenEntry={() => onSelectDay(today)}
          />
        )}

        <button
          type="button"
          onClick={onToggleExpanded}
          aria-expanded={expanded}
          className="min-h-11 min-w-0 flex-1 text-left"
        >
          <span className="block truncate font-medium text-(--text-primary)">{habit.name}</span>
          <span className="block truncate text-sm text-(--text-muted) first-letter:uppercase">
            {isArchived ? t('habitsCard.archivedAtLabel', { date: habit.archivedAt }) : meta}
          </span>
        </button>

        {!isArchived && (
          <div className="order-last flex w-full items-end justify-between gap-3 sm:order-none sm:w-auto sm:items-center sm:gap-5">
            <div className="w-24 text-sm sm:text-right">
              {progress ? (
                <span className="tabular-nums text-(--text-primary)">
                  {t(progress.period === 'week' ? 'today.weekProgress' : 'today.monthProgress', {
                    done: progress.done,
                    target: progress.target,
                  })}
                </span>
              ) : streak > 0 ? (
                <span
                  className="inline-flex items-center gap-1.5 tabular-nums text-(--warning)"
                  title={t('today.streakTitle')}
                >
                  <Flame className="h-4 w-4 shrink-0" aria-hidden />
                  {pluralDays(t, streak)}
                </span>
              ) : null}
            </div>

            <div className="flex gap-1" role="group" aria-label={t('habitsCard.gridAriaLabel')}>
              {lastDays(7, today).map((date) => {
                const checkIn = checkInForDay(habit, date)
                const height =
                  checkIn?.status === 'done' ? checkInFillPercent(habit, checkIn.value) : checkIn ? 100 : 0
                const title = dayTitle(date, [
                  checkIn ? checkInStatusLabel(t, checkIn.status) : t('detail.monthCalendar.noEntry'),
                  checkIn?.value ? `${formatNumberPl(checkIn.value)} ${habit.unit ?? ''}`.trim() : null,
                  checkIn?.note,
                ])
                return (
                  <button
                    key={date}
                    type="button"
                    onClick={() => onSelectDay(date)}
                    title={title}
                    aria-label={title}
                    className="group flex flex-col items-center gap-1 py-0.5"
                  >
                    <span
                      className={`text-xs leading-none ${
                        date === today ? 'font-semibold text-(--text-primary)' : 'text-(--text-muted)'
                      }`}
                    >
                      {letters[parseLocalYmd(date).getDay()]}
                    </span>
                    <span className="relative block h-7 w-7 overflow-hidden rounded-md bg-(--border) transition-opacity group-hover:opacity-80">
                      <span
                        className="absolute inset-x-0 bottom-0"
                        style={{
                          height: `${height}%`,
                          backgroundColor:
                            checkIn?.status === 'missed'
                              ? hexAlpha(MISSED_COLOR, 0.65)
                              : checkIn?.status === 'skipped'
                                ? hexAlpha(SKIPPED_COLOR, 0.65)
                                : accentHex,
                        }}
                      />
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="hidden w-14 text-right md:block">
              <p className="font-semibold tabular-nums text-(--text-primary)">{stats30.pct}%</p>
              <p className="text-xs text-(--text-muted)">{t('habitsCard.stats30dLabel')}</p>
            </div>
          </div>
        )}

        {isArchived && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRestore}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-(--border) px-3 text-sm text-(--text-primary) transition-colors hover:bg-(--bg-card-hover)"
            >
              <Undo2 className="h-4 w-4" aria-hidden />
              {t('habitsCard.restoreButton')}
            </button>
            <button
              type="button"
              onClick={onDelete}
              title={t('habitsCard.deletePermanentTitle')}
              aria-label={t('habitsCard.deletePermanentTitle')}
              className="rounded-lg p-3 text-(--text-muted) transition-colors hover:text-(--danger)"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleExpanded}
          aria-expanded={expanded}
          aria-label={t(expanded ? 'habitsCard.collapseAria' : 'habitsCard.expandAria')}
          className="-mx-1 shrink-0 rounded-lg p-3 text-(--text-muted) transition-colors hover:bg-(--bg-card-hover) hover:text-(--text-primary)"
        >
          <ChevronDown
            className={`h-5 w-5 transition-transform duration-200 motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reduceMotion ? 0.1 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <HabitDetails
              habit={habit}
              accentHex={accentHex}
              onSelectDay={onSelectDay}
              onEdit={onEdit}
              onArchive={onArchive}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}
