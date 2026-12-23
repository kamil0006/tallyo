import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Clock,
  Flag,
  Plus,
  Receipt,
  Repeat,
  Search,
  Target,
  TrendingUp,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useOnboarding } from '../context/OnboardingContext'
import { useQuickAdd } from '../context/QuickAddContext'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { ModalShell } from './ModalShell'
import { learningPrimaryBtnClass, learningSecondaryBtnClass } from './learning/learningFormClasses'

type StepId = 'welcome' | 'finances' | 'tasks' | 'growth' | 'start'

/** Texts are in onboarding.json under the same ids: a title, a lead and one entry per icon. */
const STEPS: { id: StepId; icons: LucideIcon[]; route?: string }[] = [
  { id: 'welcome', icons: [Wallet, CheckSquare, Target] },
  { id: 'finances', icons: [Receipt, Repeat, TrendingUp], route: '/finances' },
  { id: 'tasks', icons: [Plus, CheckSquare, CalendarDays], route: '/todo' },
  { id: 'growth', icons: [Target, Flag, Clock], route: '/habits' },
  { id: 'start', icons: [] },
]

const START_ROW_CLASS =
  'flex min-h-12 w-full items-center gap-3 rounded-lg border border-(--border) px-4 text-left text-(--text-primary) transition-colors hover:bg-(--bg-card-hover)'

function Tour({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('onboarding')
  const navigate = useNavigate()
  const { openTransaction, openQuickTodo } = useQuickAdd()
  const reduceMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  useEscapeKey(onClose)

  const step = STEPS[index]
  const isLast = index === STEPS.length - 1
  const points = step.icons.length > 0 ? (t(`${step.id}.points`, { returnObjects: true }) as string[]) : []

  const leaveFor = (action: () => void) => () => {
    onClose()
    action()
  }
  const starters: { key: string; icon: LucideIcon; run: () => void }[] = [
    { key: 'expense', icon: Receipt, run: () => openTransaction('expense') },
    { key: 'task', icon: CheckSquare, run: openQuickTodo },
    { key: 'habit', icon: Target, run: () => navigate('/habits') },
    { key: 'learning', icon: BookOpen, run: () => navigate('/learning') },
  ]

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-1 gap-1.5" role="group" aria-label={t('progressAria')}>
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t(`${s.id}.title`)}
              aria-current={i === index ? 'step' : undefined}
              className="flex-1 py-4"
            >
              <span
                className={`block h-1 rounded-full transition-colors ${i <= index ? 'bg-(--accent)' : 'bg-(--border)'}`}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 shrink-0 rounded-lg p-3 text-(--text-muted) transition-colors hover:bg-(--bg-card-hover) hover:text-(--text-primary)"
          aria-label={t('closeAria')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Same height on every step, so the buttons stay under the cursor. */}
      <motion.div
        key={step.id}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="min-h-[22rem] pt-3 sm:min-h-[22rem]"
        aria-live="polite"
      >
        <h2 className="text-2xl font-semibold text-(--text-primary)">{t(`${step.id}.title`)}</h2>
        <p className="mt-2 leading-relaxed text-(--text-muted)">{t(`${step.id}.lead`)}</p>

        {points.length > 0 && (
          <ul className="mt-6 space-y-4">
            {points.map((point, i) => {
              const Icon = step.icons[i]
              return (
                <li key={point} className="flex gap-3.5 leading-relaxed text-(--text-primary)">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-(--accent)" aria-hidden />
                  {point}
                </li>
              )
            })}
          </ul>
        )}

        {step.route && (
          <button
            type="button"
            onClick={leaveFor(() => navigate(step.route!))}
            className="mt-4 flex min-h-11 items-center gap-1.5 text-sm text-(--accent) hover:underline"
          >
            {t(`${step.id}.open`)}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        )}

        {isLast && (
          <>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {starters.map(({ key, icon: Icon, run }) => (
                <button key={key} type="button" onClick={leaveFor(run)} className={START_ROW_CLASS}>
                  <Icon className="h-5 w-5 shrink-0 text-(--accent)" aria-hidden />
                  {t(`start.${key}`)}
                </button>
              ))}
            </div>
            <p className="mt-6 flex gap-3.5 text-sm leading-relaxed text-(--text-muted)">
              <Search className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {t('start.searchHint')}
            </p>
          </>
        )}
      </motion.div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={index === 0 ? onClose : () => setIndex(index - 1)}
          className={learningSecondaryBtnClass}
        >
          {index === 0 ? t('skip') : t('back')}
        </button>
        <button
          type="button"
          onClick={isLast ? onClose : () => setIndex(index + 1)}
          className={`${learningPrimaryBtnClass} min-w-28`}
        >
          {isLast ? t('finish') : t('next')}
        </button>
      </div>
    </div>
  )
}

/** Short tour, shown on the first visit and from the help button. */
export function Onboarding() {
  const { isOpen, close } = useOnboarding()
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={close}
      maxWidth="max-w-lg"
      padding="px-5 pt-1 pb-5 sm:px-7 sm:pt-3 sm:pb-7"
      zBackdrop={9998}
      zPanel={9999}
      backdropKey="onboarding-backdrop"
      panelKey="onboarding-panel"
    >
      <Tour onClose={close} />
    </ModalShell>
  )
}
