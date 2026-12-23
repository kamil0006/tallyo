import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useHabits } from '../../context/HabitsContext'
import { useLearning } from '../../context/LearningContext'
import { formatNumberPl } from '../../lib/currency'
import { formatMinutes, getWeekDays } from '../../pages/Learning/learningUtils'
import { financeListClass } from '../finance/FinanceRow'
import { SectionTitle } from '../SectionTitle'
import { ProgressLine, dashboardRowClass } from './DashboardParts'

const LIMIT = 3
const rowClass = `group flex flex-col justify-center px-4 py-3 ${dashboardRowClass}`

/** This week's learning time and the goals still under way. */
export function DashboardGoals() {
  const { t } = useTranslation('dashboard')
  const { goals } = useHabits()
  const learning = useLearning()
  const minutes = getWeekDays(learning?.sessions ?? []).reduce((sum, d) => sum + d.minutes, 0)
  const weeklyGoal = learning?.weeklyGoalMinutes ?? 0
  const active = goals.filter((g) => g.current < g.target)

  return (
    <section>
      <SectionTitle to="/habits" linkLabel={active.length > LIMIT ? t('allGoalsCount', { count: active.length }) : t('allGoals')}>
        {t('goals')}
      </SectionTitle>
      <ul className={financeListClass}>
        <li>
          <Link to="/learning" className={rowClass}>
            <ProgressLine
              label={t('learningWeek')}
              value={weeklyGoal > 0 ? `${formatMinutes(minutes)} / ${formatMinutes(weeklyGoal)}` : formatMinutes(minutes)}
              percent={weeklyGoal > 0 ? (minutes / weeklyGoal) * 100 : 0}
            />
          </Link>
        </li>
        {active.slice(0, LIMIT).map((goal) => (
          <li key={goal.id}>
            <Link to="/habits" className={rowClass}>
              <ProgressLine
                label={goal.name}
                value={`${formatNumberPl(goal.current)} / ${formatNumberPl(goal.target)} ${goal.unit ?? ''}`.trim()}
                percent={(goal.current / goal.target) * 100}
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
