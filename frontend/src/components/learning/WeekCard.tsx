import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil, Play, Plus } from 'lucide-react'
import { useLearning } from '../../context/LearningContext'
import { formatClock, usePomodoro } from '../../context/PomodoroContext'
import { activeDateLocale, parseLocalYmd, todayYmd } from '../../lib/localDate'
import { formatMinutes, getWeekDays } from '../../pages/Learning/learningUtils'
import { FormActions, TextField } from './LearningFields'
import { LearningModal } from './LearningModal'
import { learningPrimaryBtnClass, learningSecondaryBtnClass } from './learningFormClasses'
import { SessionForm } from './forms/SessionForm'

function WeeklyGoalForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  const [value, setValue] = useState(() => String((learning?.weeklyGoalMinutes ?? 0) / 60).replace('.', ','))
  const hours = parseFloat(value.replace(',', '.'))
  const valid = hours > 0 && hours <= 24 * 7

  return (
    <LearningModal onClose={onClose} title={t('time.goalEditTitle')}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          learning?.setWeeklyGoalMinutes(Math.round(hours * 60))
          onClose()
        }}
        className="space-y-4"
      >
        <TextField
          label={t('time.hoursPerWeek')}
          inputMode="decimal"
          value={value}
          onChange={(v) => setValue(v.replace(/[^0-9,.]/g, ''))}
          autoFocus
        />
        <FormActions submitLabel={t('common.save')} disabled={!valid} onCancel={onClose} />
      </form>
    </LearningModal>
  )
}

/** This week against the goal, day by day, with the two ways to log time. */
export function WeekCard() {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  const timer = usePomodoro()
  const [dialog, setDialog] = useState<'goal' | 'session' | null>(null)
  if (!learning) return null

  const today = todayYmd()
  const goal = learning.weeklyGoalMinutes
  const days = getWeekDays(learning.sessions, today)
  const total = days.reduce((sum, d) => sum + d.minutes, 0)
  const longestDay = Math.max(60, ...days.map((d) => d.minutes))
  const timerActive = timer.status === 'running' || timer.status === 'paused'

  return (
    <section className="rounded-lg border border-(--border) bg-(--bg-card) p-4 sm:p-5">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:gap-10">
        <div className="flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-sm text-(--text-muted)">{t('time.weekGoalTitle')}</h2>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-(--text-primary)">{formatMinutes(total)}</p>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-(--border)"
              role="progressbar"
              aria-label={t('time.goalEditTitle')}
              aria-valuemin={0}
              aria-valuemax={goal}
              aria-valuenow={Math.min(total, goal)}
              aria-valuetext={`${formatMinutes(total)} / ${formatMinutes(goal)}`}
            >
              <div
                className={`h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${
                  total >= goal ? 'bg-(--positive)' : 'bg-(--accent)'
                }`}
                style={{ width: `${Math.min(100, (total / goal) * 100)}%` }}
              />
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 text-sm text-(--text-muted)">
              <span>
                {total >= goal ? t('time.goalReached') : t('time.goalRemaining', { time: formatMinutes(goal - total) })}
              </span>
              <button
                type="button"
                onClick={() => setDialog('goal')}
                title={t('time.changeGoal')}
                className="-mr-2 flex min-h-10 items-center gap-1.5 rounded-lg px-2 transition-colors hover:text-(--text-primary)"
              >
                {t('time.goalLabel', { goal: formatMinutes(goal) })}
                <Pencil className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button type="button" onClick={timer.open} className={`${learningPrimaryBtnClass} max-sm:px-2`}>
              <Play className="h-4 w-4 shrink-0" aria-hidden />
              {timerActive ? t('time.timerActive', { time: formatClock(timer.timeLeft) }) : t('time.startTimer')}
            </button>
            <button
              type="button"
              onClick={() => setDialog('session')}
              className={`${learningSecondaryBtnClass} max-sm:px-2`}
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden />
              {t('time.addSession')}
            </button>
          </div>
        </div>

        <ol className="grid h-36 grid-cols-7 gap-2" aria-label={t('time.weekDaysAria')}>
          {days.map(({ date, minutes }) => {
            const day = parseLocalYmd(date)
            return (
              <li
                key={date}
                className="flex min-w-0 flex-col items-center gap-1.5"
                title={`${day.toLocaleDateString(activeDateLocale(), { weekday: 'long' })}: ${formatMinutes(minutes)}`}
              >
                <span className="h-4 text-xs leading-4 tabular-nums text-(--text-muted)">
                  {minutes > 0 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}` : ''}
                </span>
                <span className="flex min-h-0 w-full max-w-9 flex-1 items-end overflow-hidden rounded-md bg-(--border)/50">
                  <span
                    className="w-full rounded-md bg-(--accent)"
                    style={{ height: `${(minutes / longestDay) * 100}%` }}
                  />
                </span>
                <span
                  className={`text-xs ${date === today ? 'font-semibold text-(--text-primary)' : 'text-(--text-muted)'}`}
                >
                  {day.toLocaleDateString(activeDateLocale(), { weekday: 'short' }).replace('.', '')}
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      {dialog === 'goal' && <WeeklyGoalForm onClose={() => setDialog(null)} />}
      {dialog === 'session' && <SessionForm onClose={() => setDialog(null)} />}
    </section>
  )
}
