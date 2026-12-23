import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DashboardEvents } from '../components/dashboard/DashboardEvents'
import { DashboardFinance } from '../components/dashboard/DashboardFinance'
import { DashboardGoals } from '../components/dashboard/DashboardGoals'
import { DashboardHabits } from '../components/dashboard/DashboardHabits'
import { DashboardTasks } from '../components/dashboard/DashboardTasks'
import { learningPrimaryBtnClass, learningSecondaryBtnClass } from '../components/learning/learningFormClasses'
import { useAuth } from '../context/AuthContext'
import { useQuickAdd } from '../context/QuickAddContext'
import { capitalizeFirstPl } from '../lib/capitalizeFirst'
import { activeDateLocale } from '../lib/localDate'

export function Dashboard() {
  const { t } = useTranslation('dashboard')
  const { isDemoMode } = useAuth()
  const { openQuickTodo, openTransaction } = useQuickAdd()
  const date = capitalizeFirstPl(
    new Date().toLocaleDateString(activeDateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })
  )

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-(--text-primary) sm:text-3xl">{t('title')}</h1>
          <p className="mt-1 text-base text-(--text-muted)">
            {date}
            {isDemoMode && ` · ${t('demoData')}`}
          </p>
        </div>
        <div className="flex gap-2 max-sm:w-full max-sm:flex-row-reverse">
          <button
            type="button"
            onClick={() => openTransaction('expense')}
            className={`${learningSecondaryBtnClass} max-sm:flex-1 max-sm:px-2`}
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden />
            {t('addExpense')}
          </button>
          <button
            type="button"
            onClick={openQuickTodo}
            className={`${learningPrimaryBtnClass} max-sm:flex-1 max-sm:px-2`}
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden />
            {t('addTask')}
          </button>
        </div>
      </div>

      {/* One grid, so the headings of sections side by side share a line; the cards are as tall as their content. */}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <DashboardTasks />
        <DashboardHabits />
        <DashboardEvents />
        <DashboardGoals />
      </div>

      <DashboardFinance />
    </div>
  )
}
