import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useHabits, type HabitItem } from '../context/HabitsContext'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { SimplePageSkeleton } from '../components/skeletons'
import { GoalsSection } from '../components/habits/GoalsSection'
import { HabitDayEditor } from '../components/habits/HabitDayEditor'
import { HabitForm } from '../components/habits/HabitForm'
import { HabitRow } from '../components/habits/HabitRow'
import { SectionTabs } from '../components/habits/SectionTabs'
import {
  HABIT_ACCENT_PRESETS,
  habitAccentHex,
  isHabitDueToday,
  readHabitAccentStorage,
  summarizeHabitsToday,
} from '../lib/habitUtils'
import { activeDateLocale, todayYmd } from '../lib/localDate'

export function Habits() {
  const { t } = useTranslation('habits')
  const { isDemoMode } = useAuth()
  const {
    habits,
    goals,
    addHabit,
    updateHabit,
    removeHabit,
    restoreHabit,
    deleteHabitPermanently,
    toggleCheckIn,
    upsertHabitDayValue,
    removeHabitDay,
    addGoal,
    updateGoal,
    removeGoal,
    loading,
  } = useHabits()

  /** Open form; an empty object means a new habit. */
  const [form, setForm] = useState<{ habit?: HabitItem } | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [dayEditor, setDayEditor] = useState<{ habitId: string; date: string } | null>(null)
  const [pendingRemoval, setPendingRemoval] = useState<{ habit: HabitItem; permanent: boolean } | null>(null)
  /** Colours chosen before they were saved with the habit. */
  const [storedAccents] = useState(readHabitAccentStorage)

  const { active, archived, due, rest } = useMemo(() => {
    const active = habits.filter((h) => !h.archivedAt)
    return {
      active,
      archived: habits.filter((h) => !!h.archivedAt),
      due: active.filter((h) => isHabitDueToday(h)),
      rest: active.filter((h) => !isHabitDueToday(h)),
    }
  }, [habits])

  if (loading) {
    return <SimplePageSkeleton titleWidth="w-44" />
  }

  const summary = summarizeHabitsToday(active)
  const remaining = summary.total - summary.done
  const editedDayHabit = dayEditor && habits.find((h) => h.id === dayEditor.habitId)

  const renderList = (list: HabitItem[]) => (
    <ul className="space-y-2">
      {list.map((habit) => (
        <HabitRow
          key={habit.id}
          habit={habit}
          accentHex={habitAccentHex(habit, storedAccents)}
          expanded={expandedId === habit.id}
          onToggleExpanded={() => setExpandedId((id) => (id === habit.id ? null : habit.id))}
          onToggleToday={() => toggleCheckIn(habit.id, todayYmd())}
          onSelectDay={(date) => {
            if (!habit.archivedAt) setDayEditor({ habitId: habit.id, date })
          }}
          onEdit={() => setForm({ habit })}
          onArchive={() => setPendingRemoval({ habit, permanent: false })}
          onRestore={() => restoreHabit(habit.id)}
          onDelete={() => setPendingRemoval({ habit, permanent: true })}
        />
      ))}
    </ul>
  )

  return (
    <div className="space-y-10">
      <section className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-(--text-primary) sm:text-3xl">
              {t('header.title')}
            </h1>
            <p className="mt-1 text-base text-(--text-muted)">
              {isDemoMode ? t('header.subtitleDemo') : t('header.subtitleNormal')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setForm({})}
            className="flex min-h-11 items-center gap-2 rounded-lg bg-(--accent) px-4 text-sm font-semibold text-(--bg-dark) transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {t('habitsCard.addHabitButton')}
          </button>
        </div>

        {active.length > 0 && (
          <div className="rounded-lg border border-(--border) bg-(--bg-card) p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="text-lg font-semibold text-(--text-primary)">
                {summary.total === 0
                  ? t('today.nothingPlanned')
                  : remaining === 0
                    ? t('today.allDone')
                    : t('today.remaining', { count: remaining })}
              </h2>
              <p className="text-sm text-(--text-muted)">
                {new Date().toLocaleDateString(activeDateLocale(), {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </p>
            </div>
            {summary.total > 0 && (
              <div className="mt-3 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-(--border)">
                  <div
                    className="h-full rounded-full bg-(--positive) transition-[width] duration-300 ease-out motion-reduce:transition-none"
                    style={{ width: `${(summary.done / summary.total) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium tabular-nums text-(--text-primary)">
                  {summary.done}/{summary.total}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-(--text-primary)">
            {showArchived ? t('habitsCard.archiveHeading') : t('today.heading')}
          </h2>
          <SectionTabs
            label={t('habitsCard.cardTitle')}
            value={showArchived}
            onChange={setShowArchived}
            options={[
              [false, t('habitsCard.activeTab', { count: active.length })],
              [true, t('habitsCard.archivedTab', { count: archived.length })],
            ]}
          />
        </div>

        {(showArchived ? archived : active).length === 0 ? (
          <p className="rounded-lg border border-(--border) bg-(--bg-card) p-5 text-sm text-(--text-muted)">
            {t(showArchived ? 'habitsCard.emptyArchived' : 'habitsCard.emptyActive')}
          </p>
        ) : showArchived ? (
          renderList(archived)
        ) : (
          <>
            {due.length > 0 && renderList(due)}
            {rest.length > 0 && (
              <div className="space-y-3 pt-2">
                <h3 className="text-sm text-(--text-muted)">{t('today.restHeading')}</h3>
                {renderList(rest)}
              </div>
            )}
          </>
        )}
      </section>

      <GoalsSection goals={goals} addGoal={addGoal} updateGoal={updateGoal} removeGoal={removeGoal} />

      {form && (
        <HabitForm
          habit={form.habit}
          initialColor={
            form.habit ? habitAccentHex(form.habit, storedAccents) : HABIT_ACCENT_PRESETS[1].hex
          }
          onSubmit={(name, data) => {
            if (form.habit) updateHabit(form.habit.id, { name, ...data })
            else addHabit(name, data)
            setForm(null)
          }}
          onCancel={() => setForm(null)}
        />
      )}

      {dayEditor && editedDayHabit && (
        <HabitDayEditor
          key={`${dayEditor.habitId}-${dayEditor.date}`}
          habit={editedDayHabit}
          date={dayEditor.date}
          accentHex={habitAccentHex(editedDayHabit, storedAccents)}
          onSave={(value, extras) => upsertHabitDayValue(dayEditor.habitId, dayEditor.date, value, extras)}
          onRemove={() => {
            removeHabitDay(dayEditor.habitId, dayEditor.date)
            setDayEditor(null)
          }}
          onClose={() => setDayEditor(null)}
        />
      )}

      <ConfirmDialog
        isOpen={pendingRemoval != null}
        onClose={() => setPendingRemoval(null)}
        title={pendingRemoval?.permanent ? t('confirm.deletePermanentTitle') : t('confirm.archiveTitle')}
        description={
          pendingRemoval?.permanent ? t('confirm.deletePermanentDescription') : t('confirm.archiveDescription')
        }
        emphasis={pendingRemoval ? `„${pendingRemoval.habit.name}”` : undefined}
        variant="danger"
        confirmLabel={
          pendingRemoval?.permanent ? t('confirm.deletePermanentConfirmLabel') : t('confirm.archiveConfirmLabel')
        }
        onConfirm={() => {
          if (!pendingRemoval) return
          const { habit, permanent } = pendingRemoval
          if (permanent) deleteHabitPermanently(habit.id)
          else removeHabit(habit.id)
          if (expandedId === habit.id) setExpandedId(null)
          setPendingRemoval(null)
        }}
      />
    </div>
  )
}
