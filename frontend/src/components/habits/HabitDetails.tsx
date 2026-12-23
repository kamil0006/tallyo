import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Award, Pencil, Archive } from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { HabitItem } from '../../context/HabitsContext'
import { useIsMobile } from '../../hooks/useIsMobile'
import {
  BINARY_CHART_ROLLING_DAYS,
  CHART_ALL_MAX_DAILY_POINTS,
  buildHabitChartSeries,
  buildHabitMonthCalendar,
  buildHabitMonthOptions,
  checkInForDay,
  checkInStatusLabel,
  computeHabitMonthSummary,
  computeHabitTrend,
  computeHabitWindowStats,
  computeWeekdayStats,
  countCompletionsByWeekday,
  formatHabitChartAxisTick,
  formatMonthKey,
  getLongestStreak,
  habitChartXAxisInterval,
  hexAlpha,
  isMeasurableHabit,
  pluralDays,
  weekdayCountTitle,
  weekdayDisplayName,
  weekdayShortLabels,
  weekdayShortLabelsMondayFirst,
  type HabitChartPeriod,
  type HabitChartPoint,
} from '../../lib/habitUtils'
import { activeDateLocale, parseLocalYmd, todayYmd } from '../../lib/localDate'

const SELECT_CLASS =
  'rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2 text-sm text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25 max-md:min-h-11'

type HabitDetailsProps = {
  habit: HabitItem
  accentHex: string
  onSelectDay: (date: string) => void
  onEdit: () => void
  onArchive: () => void
}

/** Expanded part of a habit row: history, chart and management actions. */
export function HabitDetails({ habit, accentHex, onSelectDay, onEdit, onArchive }: HabitDetailsProps) {
  const { t, i18n } = useTranslation('habits')
  const isMobile = useIsMobile()
  const [chartPeriod, setChartPeriod] = useState<HabitChartPeriod>('30d')
  const [calendarMonth, setCalendarMonth] = useState(() => formatMonthKey(new Date()))

  const today = todayYmd()
  const isArchived = !!habit.archivedAt
  const measurable = isMeasurableHabit(habit)
  const chartSeries = useMemo(
    () => buildHabitChartSeries(habit, measurable, chartPeriod),
    [habit, measurable, chartPeriod]
  )
  const weekdayStats = useMemo(() => computeWeekdayStats(habit, measurable), [habit, measurable])
  const weekdayCounts = useMemo(() => countCompletionsByWeekday(habit, measurable), [habit, measurable])
  const windows = useMemo(() => [7, 30, 90].map((days) => computeHabitWindowStats(habit, days)), [habit])
  const trend30 = useMemo(() => computeHabitTrend(habit, 30), [habit])
  const longestStreak = useMemo(() => getLongestStreak(habit), [habit])
  const monthOptions = useMemo(() => buildHabitMonthOptions(habit), [habit])
  const currentMonthCalendar = buildHabitMonthCalendar(habit, calendarMonth)
  const monthSummary = computeHabitMonthSummary(habit, calendarMonth)

  const chartScrollWide = chartSeries.length > 36
  const chartWeeklyAggregated = chartPeriod === 'all' && chartSeries.some((pt) => pt.label.includes('–'))
  const chartXInterval = habitChartXAxisInterval(chartSeries.length, chartPeriod, isMobile)
  const chartMargin = isMobile
    ? { top: 6, right: 6, left: 0, bottom: 22 }
    : { top: 4, right: 8, left: 4, bottom: 8 }
  const chartGradId = `hg${habit.id.replace(/[^a-zA-Z0-9]/g, '')}`

  return (
    <div className="space-y-6 border-t border-(--border) px-3 py-5 sm:px-5">
      <dl className="grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-5">
        {windows.map((s) => (
          <div key={s.days}>
            <dt className="text-sm text-(--text-muted)">{pluralDays(t, s.days)}</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums text-(--text-primary)">
              {s.pct}%{' '}
              <span className="text-xs font-normal text-(--text-muted)">
                {s.done}/{Math.max(1, s.planned - s.skipped)}
              </span>
            </dd>
          </div>
        ))}
        <div>
          <dt className="text-sm text-(--text-muted)">{t('detail.recordStreak')}</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 text-lg font-semibold tabular-nums text-(--text-primary)">
            <Award className="h-4 w-4 shrink-0 text-(--warning)" aria-hidden />
            {pluralDays(t, longestStreak)}
          </dd>
        </div>
        <div title={t('detail.trendTitle')}>
          <dt className="text-sm text-(--text-muted)">{t('detail.trendLabel')}</dt>
          <dd
            className={`mt-0.5 text-lg font-semibold tabular-nums ${
              trend30 >= 0 ? 'text-(--positive)' : 'text-(--danger)'
            }`}
          >
            {trend30 >= 0 ? '+' : ''}
            {trend30} pp
          </dd>
        </div>
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-6">
          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h4 className="text-sm font-medium text-(--text-primary)">{t('detail.chartLabel')}</h4>
              <select
                value={chartPeriod}
                onChange={(e) => setChartPeriod(e.target.value as HabitChartPeriod)}
                aria-label={t('detail.chartPeriodAria')}
                className={SELECT_CLASS}
              >
                <option value="30d">{t('detail.chartOption.d30')}</option>
                <option value="90d">{t('detail.chartOption.d90')}</option>
                <option value="month">{t('detail.chartOption.month')}</option>
                <option value="year">{t('detail.chartOption.year')}</option>
                <option value="all">{t('detail.chartOption.all')}</option>
              </select>
            </div>
            {chartWeeklyAggregated && (
              <p className="mb-2 text-sm text-(--text-muted)">
                {t('detail.weeklyAggregatedHint', { count: CHART_ALL_MAX_DAILY_POINTS })}
              </p>
            )}
            <div className={`chart-shell w-full min-w-0 ${chartScrollWide ? 'overflow-x-auto pb-1' : ''}`}>
              <div
                className="h-[180px] max-md:h-[152px]"
                style={chartScrollWide ? { minWidth: Math.max(320, chartSeries.length * 5) } : undefined}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartSeries} margin={chartMargin}>
                    <defs>
                      <linearGradient id={chartGradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={accentHex} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={accentHex} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                      vertical={!isMobile}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{
                        fill: isMobile ? 'var(--text-primary)' : 'var(--text-muted)',
                        fontSize: isMobile ? 11 : 10,
                      }}
                      interval={chartXInterval}
                      minTickGap={isMobile ? 36 : chartPeriod === 'year' ? 8 : chartSeries.length > 36 ? 4 : 24}
                      tickMargin={isMobile ? 10 : 6}
                      axisLine={!isMobile}
                      tickLine={!isMobile}
                      tickFormatter={
                        isMobile
                          ? (label) =>
                              formatHabitChartAxisTick(String(label),
                                chartSeries,
                                chartPeriod
                              )
                          : undefined
                      }
                    />
                    <YAxis
                      tick={{
                        fill: 'var(--text-muted)',
                        fontSize: isMobile ? 10 : 11,
                      }}
                      width={isMobile ? 34 : 40}
                      domain={[0, 100]}
                      tickFormatter={(v: number) => `${v}%`}
                      axisLine={!isMobile}
                      tickLine={!isMobile}
                    />
                    <Tooltip
                      cursor={{ stroke: 'var(--border)' }}
                      contentStyle={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                      }}
                      labelFormatter={(_label, payload) => {
                        const p = payload?.[0]?.payload as HabitChartPoint | undefined
                        if (!p) return ''
                        if (p.label.includes('–')) return p.label
                        if (!p.fullDate) return p.label
                        if (chartPeriod === 'year') {
                          return parseLocalYmd(p.fullDate).toLocaleDateString(activeDateLocale(), {
                            month: 'long',
                            year: 'numeric',
                          })
                        }
                        return parseLocalYmd(p.fullDate).toLocaleDateString(activeDateLocale(), {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })
                      }}
                      formatter={(value: unknown, _n, item) => {
                        const p = item?.payload as HabitChartPoint
                        const pct = typeof value === 'number' ? value : (p?.pct ?? 0)
                        const parts: string[] = [t('detail.tooltip.completion', { pct: Math.round(pct) })]
                        if (
                          measurable &&
                          p?.fullDate &&
                          chartPeriod !== 'year' &&
                          !p.label.includes('–')
                        ) {
                          const raw = checkInForDay(habit, p.fullDate)?.value
                          if (raw != null && raw > 0) {
                            parts.push(
                              t('detail.tooltip.dayValue', {
                                value: raw,
                                unit: habit.unit ? ` ${habit.unit}` : '',
                              })
                            )
                          }
                        }
                        if (
                          !measurable &&
                          chartPeriod !== 'year' &&
                          p?.rollingDone != null &&
                          !p.label.includes('–')
                        ) {
                          parts.push(
                            t('detail.tooltip.rollingWindow', {
                              done: p.rollingDone,
                              total: BINARY_CHART_ROLLING_DAYS,
                            })
                          )
                        }
                        if (chartPeriod === 'year') {
                          parts.push(
                            measurable
                              ? t('detail.tooltip.yearAvgMeasurable')
                              : t('detail.tooltip.yearAvgBinary')
                          )
                        }
                        if (p.label.includes('–')) {
                          parts.push(
                            measurable
                              ? t('detail.tooltip.weekAvgMeasurable')
                              : t('detail.tooltip.weekAvgBinary')
                          )
                        }
                        return [parts.join(' · '), t('detail.tooltip.seriesName')]
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="pct"
                      stroke={accentHex}
                      strokeWidth={2}
                      fillOpacity={1}
                      fill={`url(#${chartGradId})`}
                      name={t('detail.tooltip.seriesName')}
                      baseValue={0}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {weekdayStats.bestIdx != null && weekdayStats.maxAvg > 0 && (
            <section role="img" aria-label={t('detail.weekday.statsAriaLabel')}>
              <h4 className="mb-3 text-sm text-(--text-muted)">
                <span className="font-medium text-(--text-primary)">{t('detail.weekday.sectionTitle')}</span>
                {' · '}
                {t('detail.weekday.bestPrefix', { day: weekdayDisplayName(i18n.language, weekdayStats.bestIdx) })}
              </h4>
              <div className="grid grid-cols-7 items-end gap-x-2 sm:gap-x-3">
                {weekdayShortLabels(i18n.language).map((wd, i) => (
                  <div
                    key={i}
                    className="flex min-h-0 min-w-0 flex-col items-center justify-end gap-2"
                  >
                    <div className="flex h-12 w-full items-end justify-center rounded-md bg-(--bg-card)/40 px-1">
                      <div
                        className="w-3.5 max-w-full shrink-0 rounded-t-sm sm:w-4"
                        style={{
                          height: `${Math.max(
                            3,
                            Math.round((weekdayStats.avg[i] / 100) * 44)
                          )}px`,
                          backgroundColor: accentHex,
                          opacity:
                            weekdayStats.bestIdx === i ? 1 : 0.42,
                        }}
                      />
                    </div>
                    <span
                      className="w-full text-center text-xs tabular-nums leading-none tracking-tight text-(--text-muted)"
                      title={weekdayCountTitle(t, i18n.language, i, weekdayCounts[i])}
                    >
                      {weekdayCounts[i]}×
                    </span>
                    <span className="w-full text-center text-xs leading-tight text-(--text-muted)">
                      {wd}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <section className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h4 className="text-sm font-medium text-(--text-primary)">{t('detail.monthCalendar.summary')}</h4>
            <select
              value={calendarMonth}
              onChange={(e) => setCalendarMonth(e.target.value)}
              aria-label={t('detail.monthCalendar.monthLabel')}
              className={SELECT_CLASS}
            >
              {monthOptions.map((month) => (
                <option key={month.key} value={month.key}>
                  {month.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-7 gap-1.5 max-md:gap-1">
            {weekdayShortLabelsMondayFirst(i18n.language).map((day, dayIdx) => (
              <span
                key={dayIdx}
                className="flex h-6 items-center justify-center text-xs font-medium text-(--text-muted) sm:h-7"
              >
                {day}
              </span>
            ))}
            {currentMonthCalendar.map((day) =>
              day.kind === 'blank' ? (
                <span key={day.key} aria-hidden className="h-9" />
              ) : (
                <button
                  type="button"
                  disabled={isArchived || day.date > today}
                  key={day.date}
                  onClick={() =>
                    onSelectDay(day.date)
                  }
                  title={`${day.date} — ${
                    day.status === 'empty'
                      ? t('detail.monthCalendar.noEntry')
                      : checkInStatusLabel(t, day.status)
                  }`}
                  className={`flex h-8 items-center justify-center rounded-md border text-xs tabular-nums text-(--text-primary) transition-transform hover:scale-105 disabled:cursor-default disabled:hover:scale-100 sm:h-9 border-(--border)/40`}
                  style={{
                    backgroundColor:
                      day.status === 'done'
                        ? hexAlpha(accentHex, Math.max(0.16, day.pct / 180))
                        : day.status === 'missed'
                          ? 'rgba(248,113,113,0.22)'
                          : day.status === 'skipped'
                            ? 'rgba(148,163,184,0.22)'
                            : 'transparent',
                  }}
                >
                  {day.day}
                </button>
              )
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-(--text-muted)">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: hexAlpha(accentHex, 0.55) }} />
              {t('checkInStatus.done')}: {monthSummary.done}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-red-400/70" />
              {t('checkInStatus.missed')}: {monthSummary.missed}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-400/70" />
              {t('checkInStatus.skipped')}: {monthSummary.skipped}
            </span>
          </div>
        </section>
      </div>

      {!isArchived && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-(--border) px-4 text-sm text-(--text-primary) transition-colors hover:bg-(--bg-card-hover)"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            {t('habitsCard.editTitle')}
          </button>
          <button
            type="button"
            onClick={onArchive}
            className="flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm text-(--text-muted) transition-colors hover:bg-(--bg-card-hover) hover:text-(--text-primary)"
          >
            <Archive className="h-4 w-4" aria-hidden />
            {t('habitsCard.archiveTitle')}
          </button>
        </div>
      )}
    </div>
  )
}
