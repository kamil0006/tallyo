import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import type { GoalItem } from '../../context/HabitsContext'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { useIsMobile } from '../../hooks/useIsMobile'
import { formatNumberPl } from '../../lib/currency'
import { goalQuickStep, goalStatusChip, parseGoalNumber, sanitizeGoalNumber } from '../../lib/habitUtils'
import { ConfirmDialog } from '../ConfirmDialog'
import { ModalShell } from '../ModalShell'
import { SectionTabs } from './SectionTabs'

type GoalData = { name: string; target: number; current: number; unit?: string }

function GoalForm({
  goal,
  onSubmit,
  onCancel,
}: {
  goal?: GoalItem
  onSubmit: (data: GoalData) => void
  onCancel: () => void
}) {
  const { t } = useTranslation('habits')
  const isMobile = useIsMobile()
  useEscapeKey(onCancel)
  const [name, setName] = useState(goal?.name ?? '')
  const [target, setTarget] = useState(goal ? String(goal.target) : '')
  const [current, setCurrent] = useState(goal ? String(goal.current) : '0')
  const [unit, setUnit] = useState(goal?.unit ?? '')

  const submit = () => {
    const parsedTarget = parseGoalNumber(target)
    if (!name.trim() || parsedTarget <= 0) return
    onSubmit({
      name: name.trim(),
      target: parsedTarget,
      current: Math.min(parseGoalNumber(current), parsedTarget),
      unit: unit.trim() || undefined,
    })
  }

  const formFields = (
    <div className="space-y-4">
      <div>
        <label htmlFor="goal-name" className="mb-2 block text-base text-(--text-muted)">
          {t('goalForm.nameLabel')}
        </label>
        <input
          id="goal-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit()
          }}
          className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
          autoFocus={!isMobile}
          placeholder={t('goalForm.namePlaceholder')}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="goal-current" className="mb-2 block text-base text-(--text-muted)">
            {t('goalForm.currentLabel')}
          </label>
          <input
            id="goal-current"
            type="text"
            inputMode="decimal"
            value={current}
            onChange={(e) => setCurrent(sanitizeGoalNumber(e.target.value))}
            className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
          />
        </div>
        <div>
          <label htmlFor="goal-target" className="mb-2 block text-base text-(--text-muted)">
            {t('goalForm.targetLabel')}
          </label>
          <input
            id="goal-target"
            type="text"
            inputMode="decimal"
            value={target}
            onChange={(e) => setTarget(sanitizeGoalNumber(e.target.value))}
            className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
            placeholder={t('goalForm.targetPlaceholder')}
          />
        </div>
        <div>
          <label htmlFor="goal-unit" className="mb-2 block text-base text-(--text-muted)">
            {t('goalForm.unitLabel')}
          </label>
          <input
            id="goal-unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25"
            placeholder={t('goalForm.unitPlaceholder')}
          />
        </div>
      </div>
      <div className="space-y-2 border-t border-(--border)/60 pt-4 sm:flex sm:flex-wrap sm:gap-2 sm:space-y-0">
        <button
          type="button"
          onClick={submit}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-(--accent)/40 bg-(--accent)/15 px-4 py-3 text-base text-(--accent) hover:bg-(--accent)/25 sm:w-auto sm:py-2"
        >
          {goal ? t('goalsCard.save') : t('goalForm.submitAdd')}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-(--border) px-4 py-2.5 text-base text-(--text-muted) hover:bg-(--bg-card) sm:w-auto sm:py-2"
        >
          {t('goalForm.cancel')}
        </button>
      </div>
    </div>
  )

  return (
    <ModalShell isOpen onClose={onCancel} maxWidth="max-w-lg" padding="px-4 pt-2 pb-4 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold text-(--text-primary)">
          {goal ? t('goalsCard.editTitle') : t('goalForm.newTitle')}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="-mr-2 -mt-1 shrink-0 rounded-lg p-2.5 text-(--text-muted) hover:bg-(--bg-card-hover) hover:text-(--text-primary)"
          aria-label={t('goalForm.closeAria')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {formFields}
    </ModalShell>
  )
}

/** Label for the "+N" goal button. Free-text units like "książek" are genitive plural,
 *  which reads wrong for 1–4 ("+1 książek"), so only short units (zł, km, h) are kept there. */
function formatGoalStep(step: number, unit: string | null | undefined): string {
  const u = unit?.trim()
  if (!u) return String(step)
  const isShortUnit = u.length <= 3 || u.endsWith('.')
  return isShortUnit || step >= 5 ? `${step} ${u}` : String(step)
}

type GoalsSectionProps = {
  goals: GoalItem[]
  addGoal: (goal: GoalData) => void
  updateGoal: (id: string, updates: Partial<GoalData>) => void
  removeGoal: (id: string) => void
}

export function GoalsSection({ goals, addGoal, updateGoal, removeGoal }: GoalsSectionProps) {
  const { t } = useTranslation('habits')
  /** Open form; an empty object means a new goal. */
  const [form, setForm] = useState<{ goal?: GoalItem } | null>(null)
  const [showCompletedGoals, setShowCompletedGoals] = useState(false)
  const [goalPendingDelete, setGoalPendingDelete] = useState<{
    id: string
    name: string
    completed: boolean
  } | null>(null)
  const [goalToast, setGoalToast] = useState<{
    type: 'progress' | 'completed'
    goalId: string
    goalName: string
    previousValue: number
  } | null>(null)
  const goalToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (goalToastTimerRef.current) clearTimeout(goalToastTimerRef.current)
    },
    []
  )

  const activeGoals = goals.filter((g) => g.current < g.target)
  const completedGoals = goals.filter((g) => g.current >= g.target)
  const visibleGoals = showCompletedGoals ? completedGoals : activeGoals

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h2 className="text-lg font-semibold text-(--text-primary)">{t('goalsCard.cardTitle')}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <SectionTabs
            label={t('goalsCard.cardTitle')}
            value={showCompletedGoals}
            onChange={setShowCompletedGoals}
            options={[
              [false, t('goalsCard.activeTab', { count: activeGoals.length })],
              [true, t('goalsCard.completedTab', { count: completedGoals.length })],
            ]}
          />
          <button
            type="button"
            onClick={() => setForm({})}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-(--border) px-4 text-sm font-medium text-(--text-primary) transition-colors hover:bg-(--bg-card-hover)"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {t('goalsCard.addGoalButton')}
          </button>
        </div>
      </div>

      {visibleGoals.length === 0 ? (
        <p className="rounded-lg border border-(--border) bg-(--bg-card) p-5 text-sm text-(--text-muted)">
          {showCompletedGoals ? t('goalsCard.emptyCompleted') : t('goalsCard.emptyActive')}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleGoals.map((goal) => {
            const pct = Math.min(100, (goal.current / goal.target) * 100)
            const pctRounded = Math.round(pct)
            const remaining = Math.max(0, goal.target - goal.current)
            const step = goalQuickStep(goal.target)
            const chip = goalStatusChip(t, pctRounded)
            return (
              <div key={goal.id} className="flex flex-col rounded-lg border border-(--border) bg-(--bg-card) p-4">
                {/* Header row: name + status chip + pct */}
                <div className="mb-1 flex items-start justify-between gap-3">
                  <p className="font-medium text-base leading-snug">{goal.name}</p>
                  <div className="flex shrink-0 items-center gap-2">
                    {chip && (
                      <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${chip.cls}`}>
                        {chip.label}
                      </span>
                    )}
                    <span className="text-base font-semibold tabular-nums text-(--text-primary)">
                      {pctRounded}%
                    </span>
                  </div>
                </div>
                {/* Subline: progress + insight */}
                <p className="mb-3 text-sm text-(--text-muted)">
                  {t('goalsCard.progressSummary', {
                    current: formatNumberPl(goal.current),
                    target: formatNumberPl(goal.target),
                    unit: goal.unit ? ` ${goal.unit}` : '',
                  })}
                  {remaining > 0
                    ? t('goalsCard.remainingSuffix', {
                        remaining: formatNumberPl(remaining),
                        unit: goal.unit ? ` ${goal.unit}` : '',
                      })
                    : t('goalsCard.achievedSuffix')}
                </p>
                {/* Progress bar */}
                <div className="mb-3 h-2 overflow-hidden rounded-full bg-(--bg-card)">
                  <div
                    className="h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
                    style={{
                      width: `${pct}%`,
                      background:
                        pctRounded >= 100
                          ? 'var(--positive)'
                          : 'linear-gradient(to right, var(--accent), var(--positive))',
                    }}
                  />
                </div>
                {/* Action buttons */}
                <div className="mt-auto flex items-center gap-1">
                  {remaining > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const newValue = Math.min(goal.current + step, goal.target)
                        const isNowCompleted = newValue >= goal.target
                        const prevValue = goal.current
                        updateGoal(goal.id, { current: newValue })
                        if (goalToastTimerRef.current) clearTimeout(goalToastTimerRef.current)
                        setGoalToast({
                          type: isNowCompleted ? 'completed' : 'progress',
                          goalId: goal.id,
                          goalName: goal.name,
                          previousValue: prevValue,
                        })
                        goalToastTimerRef.current = setTimeout(() => {
                          setGoalToast(null)
                          if (isNowCompleted) setShowCompletedGoals(true)
                        }, isNowCompleted ? 2500 : 5000)
                      }}
                      className="flex items-center gap-1 rounded-lg border border-(--accent)/40 bg-(--accent)/10 px-3 py-1.5 text-base text-(--accent) hover:bg-(--accent)/20 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      {formatGoalStep(step, goal.unit)}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setForm({ goal })}
                    className="p-3 text-(--text-muted) hover:text-(--accent) transition-colors"
                    title={t('goalsCard.editTitle')}
                    aria-label={t('goalsCard.editTitle')}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setGoalPendingDelete({
                        id: goal.id,
                        name: goal.name,
                        completed: pctRounded >= 100,
                      })
                    }
                    className="p-3 text-(--text-muted) hover:text-(--danger) transition-colors"
                    title={t('goalsCard.deleteTitle')}
                    aria-label={t('goalsCard.deleteTitle')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {form && (
        <GoalForm
          goal={form.goal}
          onSubmit={(data) => {
            if (form.goal) updateGoal(form.goal.id, data)
            else addGoal(data)
            setForm(null)
          }}
          onCancel={() => setForm(null)}
        />
      )}

      <ConfirmDialog
        isOpen={goalPendingDelete != null}
        onClose={() => setGoalPendingDelete(null)}
        title={goalPendingDelete?.completed ? t('confirm.deleteCompletedGoalTitle') : t('confirm.deleteGoalTitle')}
        description={
          goalPendingDelete?.completed
            ? t('confirm.deleteCompletedGoalDescription')
            : t('confirm.deleteGoalDescription')
        }
        emphasis={goalPendingDelete ? `„${goalPendingDelete.name}"` : undefined}
        variant="danger"
        confirmLabel={t('confirm.deleteConfirmLabel')}
        onConfirm={() => {
          if (!goalPendingDelete) return
          removeGoal(goalPendingDelete.id)
          setGoalPendingDelete(null)
        }}
      />

      {goalToast && createPortal(
        <AnimatePresence>
          <motion.div
            key="goal-toast"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-6 left-1/2 z-10000 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-(--border) bg-(--bg-card) px-4 py-3 shadow-2xl"
          >
            {goalToast.type === 'completed' ? (
              <>
                <span className="text-base font-medium text-(--positive)">
                  {t('toast.goalCompleted', { name: goalToast.goalName })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    updateGoal(goalToast.goalId, { current: goalToast.previousValue })
                    if (goalToastTimerRef.current) clearTimeout(goalToastTimerRef.current)
                    setGoalToast(null)
                  }}
                  className="text-sm text-(--text-muted) underline hover:text-(--text-primary)"
                >
                  {t('toast.undo')}
                </button>
              </>
            ) : (
              <>
                <span className="text-base text-(--text-muted)">
                  {t('toast.progressAdded', { name: goalToast.goalName })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    updateGoal(goalToast.goalId, { current: goalToast.previousValue })
                    if (goalToastTimerRef.current) clearTimeout(goalToastTimerRef.current)
                    setGoalToast(null)
                  }}
                  className="text-sm font-medium text-(--accent) hover:opacity-80"
                >
                  {t('toast.undo')}
                </button>
              </>
            )}
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </section>
  )
}
