import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useHabits } from '../../context/HabitsContext'
import { habitAccentHex, isHabitDueToday, readHabitAccentStorage, summarizeHabitsToday } from '../../lib/habitUtils'
import { todayYmd } from '../../lib/localDate'
import { HabitCheckButton } from '../habits/HabitCheckButton'
import { HabitDayEditor } from '../habits/HabitDayEditor'
import { financeListClass } from '../finance/FinanceRow'
import { SectionTitle } from '../SectionTitle'
import { DashboardEmpty, DashboardListSkeleton, dashboardRowClass } from './DashboardParts'

const LIMIT = 5

/** Habits planned for today, ticked off in place. */
export function DashboardHabits() {
  const { t } = useTranslation('dashboard')
  const { habits, loading, toggleCheckIn, upsertHabitDayValue, removeHabitDay } = useHabits()
  const [storedAccents] = useState(readHabitAccentStorage)
  const [editedId, setEditedId] = useState<string | null>(null)

  const today = todayYmd()
  const due = habits.filter((h) => isHabitDueToday(h))
  const { done, total } = summarizeHabitsToday(due)
  const edited = habits.find((h) => h.id === editedId)

  return (
    <section>
      <SectionTitle to="/habits" linkLabel={due.length > LIMIT ? t('allHabitsCount', { count: habits.filter((h) => !h.archivedAt).length }) : t('allHabits')}>
        {t('habits')}
        {total > 0 && (
          <span className="ml-2 font-normal tabular-nums text-(--text-muted)">
            {done}/{total}
          </span>
        )}
      </SectionTitle>
      {loading ? (
        <DashboardListSkeleton />
      ) : due.length === 0 ? (
        <DashboardEmpty>{t('noHabits')}</DashboardEmpty>
      ) : (
        <ul className={financeListClass}>
          {due.slice(0, LIMIT).map((habit) => (
            <li key={habit.id} className={`flex items-center gap-3 px-3 py-2 ${dashboardRowClass}`}>
              <HabitCheckButton
                habit={habit}
                accentHex={habitAccentHex(habit, storedAccents)}
                onToggle={() => toggleCheckIn(habit.id, today)}
                onOpenEntry={() => setEditedId(habit.id)}
              />
              <Link
                to="/habits"
                className="min-w-0 flex-1 py-2 text-(--text-primary) hover:text-(--accent)"
              >
                <span className="line-clamp-2 [overflow-wrap:anywhere]">{habit.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {edited && (
        <HabitDayEditor
          key={edited.id}
          habit={edited}
          date={today}
          accentHex={habitAccentHex(edited, storedAccents)}
          onSave={(value, extras) => upsertHabitDayValue(edited.id, today, value, extras)}
          onRemove={() => {
            removeHabitDay(edited.id, today)
            setEditedId(null)
          }}
          onClose={() => setEditedId(null)}
        />
      )}
    </section>
  )
}
