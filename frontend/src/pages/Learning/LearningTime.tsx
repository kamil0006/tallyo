import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartPeriodSelector } from '../../components/ChartPeriodSelector'
import { LearningEmpty, LearningItem } from '../../components/learning/LearningList'
import { SessionForm } from '../../components/learning/forms/SessionForm'
import { learningSecondaryBtnClass } from '../../components/learning/learningFormClasses'
import { useUndoDelete } from '../../components/learning/UndoToast'
import { WeekCard } from '../../components/learning/WeekCard'
import { getMonthsInQuarter, useChartPeriod } from '../../context/ChartPeriodContext'
import { useLearning, type LearningSession } from '../../context/LearningContext'
import { activeDateLocale, formatLocalYmd, parseLocalYmd } from '../../lib/localDate'
import { firstYearOf } from '../../lib/periodOptions'
import { formatDay, formatMinutes, sortSessions } from './learningUtils'

const PAGE_SIZE = 15

export function LearningTime() {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  const period = useChartPeriod()?.period
  const locale = activeDateLocale()
  const [editing, setEditing] = useState<LearningSession | null>(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const { pendingId, toast, scheduleDelete } = useUndoDelete<LearningSession>(
    useCallback((id) => learning?.deleteSession(id), [learning])
  )

  const sessions = useMemo(
    () => sortSessions((learning?.sessions ?? []).filter((s) => s.id !== pendingId)),
    [learning, pendingId]
  )

  const firstYear = useMemo(() => firstYearOf(sessions.map((s) => s.date)), [sessions])

  /** Minutes per day for a month, per month for a quarter or a year. `start` is the date prefix summed. */
  const chartData = useMemo(() => {
    const sumFor = (start: string) =>
      sessions.filter((s) => s.date.startsWith(start)).reduce((sum, s) => sum + s.minutes, 0)
    const now = new Date()

    if (period?.type === 'month') {
      const days = new Date(period.year, period.month + 1, 0).getDate()
      return Array.from({ length: days }, (_, i) => {
        const date = formatLocalYmd(new Date(period.year, period.month, i + 1))
        const title = parseLocalYmd(date).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
        return { label: String(i + 1), title, minutes: sumFor(date) }
      })
    }
    const months =
      period?.type === 'quarter'
        ? getMonthsInQuarter(period.quarter, period.year)
        : Array.from({ length: 12 }, (_, month) => ({ month, year: period?.year ?? now.getFullYear() }))
    return months.map(({ month, year }) => {
      const first = new Date(year, month, 1)
      return {
        label: first.toLocaleDateString(locale, { month: 'short' }).replace('.', ''),
        title: first.toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
        minutes: sumFor(formatLocalYmd(first).slice(0, 7)),
      }
    })
  }, [sessions, period, locale])

  if (!learning) return null

  const chartTotal = chartData.reduce((sum, d) => sum + d.minutes, 0)
  // Whole hours on the axis: rounding half-hour steps would repeat labels.
  const maxHours = Math.max(1, Math.ceil(Math.max(...chartData.map((d) => d.minutes)) / 60))
  const hourStep = Math.max(1, Math.ceil(maxHours / 4))
  const yTicks = Array.from({ length: Math.ceil(maxHours / hourStep) + 1 }, (_, i) => i * hourStep * 60)

  return (
    <div className="space-y-8">
      <WeekCard />

      <section className="rounded-lg border border-(--border) bg-(--bg-card) p-4 sm:p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-(--text-primary)">{t('time.trendTitle')}</h2>
            <p className="text-sm text-(--text-muted)">{t('time.trendTotal', { time: formatMinutes(chartTotal) })}</p>
          </div>
          <div>
            <ChartPeriodSelector firstYear={firstYear} />
          </div>
        </div>
        <div className="chart-shell h-48 w-full sm:h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                minTickGap={12}
              />
              <YAxis
                width={36}
                domain={[0, yTicks[yTicks.length - 1]]}
                ticks={yTicks}
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                tickFormatter={(v: number) => `${v / 60} h`}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--bg-card-hover)' }}
                contentStyle={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                }}
                labelStyle={{ color: 'var(--text-primary)' }}
                itemStyle={{ color: 'var(--text-primary)' }}
                labelFormatter={(label, payload) =>
                  (payload?.[0]?.payload as { title: string } | undefined)?.title ?? label
                }
                formatter={(value: number | undefined) => [formatMinutes(value ?? 0), t('time.chartLabel')]}
              />
              <Bar
                dataKey="minutes"
                fill="var(--accent)"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-(--text-primary)">
          {t('time.sessionHistoryTitle')}{' '}
          <span className="font-normal tabular-nums text-(--text-muted)">{sessions.length}</span>
        </h2>
        {sessions.length === 0 ? (
          <LearningEmpty>{t('time.noSessionsYet')}</LearningEmpty>
        ) : (
          <ul className="divide-y divide-(--border) rounded-lg border border-(--border) bg-(--bg-card)">
            {sessions.slice(0, visibleCount).map((s) => (
              <LearningItem
                key={s.id}
                inline
                title={s.topic}
                meta={[formatDay(s.date, t), t(`sessionType.${s.type}`), s.category, s.note]}
                actions={
                  <span className="mr-2 whitespace-nowrap text-sm font-medium tabular-nums text-(--text-primary) max-sm:mr-1">
                    {formatMinutes(s.minutes)}
                  </span>
                }
                onEdit={() => setEditing(s)}
                onDelete={() => scheduleDelete(s, s.topic)}
              />
            ))}
          </ul>
        )}
        {sessions.length > visibleCount && (
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className={learningSecondaryBtnClass}
          >
            {t('time.showMore')}
          </button>
        )}
      </section>

      {editing && <SessionForm key={editing.id} session={editing} onClose={() => setEditing(null)} />}
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
