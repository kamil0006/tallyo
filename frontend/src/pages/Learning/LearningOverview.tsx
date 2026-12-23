import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BookOpen, FolderKanban, GraduationCap, Play, type LucideIcon } from 'lucide-react'
import { LearningEmpty, ProgressBar, learningItemActionClass } from '../../components/learning/LearningList'
import { WeekCard } from '../../components/learning/WeekCard'
import { useLearning, type Project, type SessionType } from '../../context/LearningContext'
import { usePomodoro } from '../../context/PomodoroContext'
import { formatDay, formatMinutes, sortSessions } from './learningUtils'

const RECENT_SESSIONS = 5
const PRIORITY_ORDER: Record<NonNullable<Project['priority']>, number> = { wysoki: 0, sredni: 1, niski: 2 }

type CurrentItem = {
  key: string
  name: string
  detail?: string
  progress?: number
  route: string
  icon: LucideIcon
  sessionType: SessionType
}

export function LearningOverview() {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  const { openFor } = usePomodoro()
  if (!learning) return null

  const { sessions, courses, projects, books } = learning
  const recentSessions = sortSessions(sessions).slice(0, RECENT_SESSIONS)

  const current: CurrentItem[] = [
    ...courses
      .filter((c) => c.status === 'w_trakcie')
      .map((c) => ({
        key: `course-${c.id}`,
        name: c.name,
        detail: c.nextLesson,
        progress: c.progress,
        route: '/learning/courses',
        icon: GraduationCap,
        sessionType: 'kurs' as const,
      })),
    ...projects
      .filter((p) => p.status === 'w_trakcie' || p.status === 'mvp')
      .sort((a, b) => PRIORITY_ORDER[a.priority ?? 'niski'] - PRIORITY_ORDER[b.priority ?? 'niski'])
      .map((p) => ({
        key: `project-${p.id}`,
        name: p.name,
        detail: p.nextStep ?? p.description,
        route: '/learning/projects',
        icon: FolderKanban,
        sessionType: 'projekt' as const,
      })),
    ...books
      .filter((b) => b.status === 'czytam')
      .map((b) => ({
        key: `book-${b.id}`,
        name: b.title,
        detail: b.author,
        route: '/learning/books',
        icon: BookOpen,
        sessionType: 'ksiazka' as const,
      })),
  ]

  const totals = [
    [t('overview.totalTime'), formatMinutes(sessions.reduce((sum, s) => sum + s.minutes, 0))],
    [t('overview.totalSessions'), sessions.length],
    [t('overview.totalCourses'), courses.filter((c) => c.status === 'ukonczony').length],
    [t('overview.totalBooks'), books.filter((b) => b.status === 'przeczytane').length],
  ]

  return (
    <div className="space-y-8">
      <WeekCard />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
        <section className="space-y-3">
          <h2 className="flex min-h-10 items-center text-lg font-semibold text-(--text-primary)">
            {t('overview.currentlyLearning')}
          </h2>
          {current.length === 0 ? (
            <div className="space-y-4 rounded-lg border border-(--border) bg-(--bg-card) p-5">
              <p className="text-sm text-(--text-muted)">{t('overview.nothingActive')}</p>
              <div className="flex flex-wrap gap-2">
                {[
                  ['/learning/courses', 'layout.navCourses', GraduationCap] as const,
                  ['/learning/projects', 'layout.navProjects', FolderKanban] as const,
                  ['/learning/books', 'layout.navBooks', BookOpen] as const,
                ].map(([route, labelKey, Icon]) => (
                  <Link key={route} to={route} className={learningItemActionClass}>
                    <Icon className="h-4 w-4" aria-hidden />
                    {t(labelKey)}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-(--border) rounded-lg border border-(--border) bg-(--bg-card)">
              {current.map((item) => (
                <li key={item.key} className="flex items-center gap-3 px-4 py-3.5">
                  <item.icon className="h-5 w-5 shrink-0 self-start text-(--text-muted) sm:self-center" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <Link to={item.route} className="font-medium text-(--text-primary) hover:text-(--accent)">
                      {item.name}
                    </Link>
                    {item.detail && <p className="text-sm text-(--text-muted)">{item.detail}</p>}
                    {item.progress !== undefined && <ProgressBar value={item.progress} className="mt-2" />}
                  </div>
                  <button
                    type="button"
                    onClick={() => openFor(item.name, item.sessionType)}
                    aria-label={t('overview.studyAria', { name: item.name })}
                    className={`${learningItemActionClass} shrink-0`}
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden />
                    {t('overview.study')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex min-h-10 items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-(--text-primary)">{t('overview.recentSessions')}</h2>
            {recentSessions.length > 0 && (
              <Link to="/learning/hours" className="py-2 text-sm text-(--accent) hover:underline">
                {t('overview.history')}
              </Link>
            )}
          </div>
          {recentSessions.length === 0 ? (
            <LearningEmpty>{t('time.noSessionsYet')}</LearningEmpty>
          ) : (
            <ul className="divide-y divide-(--border) rounded-lg border border-(--border) bg-(--bg-card)">
              {recentSessions.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-(--text-primary)" title={s.topic}>
                      {s.topic}
                    </p>
                    <p className="text-sm text-(--text-muted)">{formatDay(s.date, t)}</p>
                  </div>
                  <span className="shrink-0 text-sm font-medium tabular-nums text-(--text-primary)">
                    {formatMinutes(s.minutes)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-(--border) pt-6 sm:grid-cols-4">
        {totals.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-(--text-muted)">{label}</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums text-(--text-primary)">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
