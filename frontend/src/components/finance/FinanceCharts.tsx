import type { ComponentProps, ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useTranslation } from 'react-i18next'
import { formatNumberCompactPl, formatNumberPl, formatPln } from '../../lib/currency'
import { activeDateLocale } from '../../lib/localDate'

/** Shades of the income and expense colours that stay apart for colour-blind readers next to each other. */
const INCOME_COLOR = '#1f8f63'
const EXPENSE_COLOR = '#d9798f'

const margin = { top: 8, right: 8, left: 0, bottom: 0 }
const tick = { fill: 'var(--text-muted)', fontSize: 12 }
const grid = <CartesianGrid stroke="var(--border)" vertical={false} />

const xAxisProps = { tick, axisLine: false, tickLine: false, minTickGap: 16 }
const yAxisProps = {
  tick,
  axisLine: false,
  tickLine: false,
  width: 56,
  tickCount: 5,
  tickFormatter: formatNumberCompactPl,
}
const tooltipProps: ComponentProps<typeof Tooltip> = {
  contentStyle: { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px' },
  labelStyle: { color: 'var(--text-primary)' },
  itemStyle: { color: 'var(--text-primary)' },
  formatter: (value) => formatPln(Number(value)),
}
const barCursor = { fill: 'var(--bg-card-hover)' }

function ChartBox({ label, legend, children }: { label: string; legend?: [string, string][]; children: ReactNode }) {
  return (
    <figure>
      {legend && (
        <figcaption className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-(--text-muted)">
          {legend.map(([name, color]) => (
            <span key={name} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} aria-hidden />
              {name}
            </span>
          ))}
        </figcaption>
      )}
      <div className="chart-shell h-56 sm:h-64" role="img" aria-label={label}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

export function IncomeExpenseChart({ data }: { data: { label: string; income: number; expenses: number }[] }) {
  const { t } = useTranslation('finances')
  return (
    <ChartBox
      label={t('analytics.byMonth')}
      legend={[
        [t('overview.income'), INCOME_COLOR],
        [t('overview.expenses'), EXPENSE_COLOR],
      ]}
    >
      <BarChart data={data} margin={margin} barGap={2}>
        {grid}
        <XAxis dataKey="label" {...xAxisProps} />
        <YAxis {...yAxisProps} />
        <Tooltip {...tooltipProps} cursor={barCursor} />
        <Bar
          dataKey="income"
          name={t('overview.income')}
          fill={INCOME_COLOR}
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
          isAnimationActive={false}
        />
        <Bar
          dataKey="expenses"
          name={t('overview.expenses')}
          fill={EXPENSE_COLOR}
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartBox>
  )
}

type PacePoint = { day: number; current: number | null; previous: number | null }

/** Spending adding up day by day, against the month before. */
export function SpendingPaceChart({
  data,
  currentLabel,
  previousLabel,
}: {
  data: PacePoint[]
  currentLabel: string
  /** Null when there was no spending to compare with. */
  previousLabel: string | null
}) {
  const { t } = useTranslation('finances')
  return (
    <ChartBox
      label={t('analytics.pace')}
      legend={[
        [currentLabel, 'var(--accent)'],
        ...(previousLabel ? ([[previousLabel, 'var(--text-muted)']] as [string, string][]) : []),
      ]}
    >
      <LineChart data={data} margin={margin}>
        {grid}
        <XAxis dataKey="day" {...xAxisProps} />
        <YAxis {...yAxisProps} />
        <Tooltip {...tooltipProps} labelFormatter={(day) => t('analytics.day', { day })} />
        {previousLabel && (
          <Line
            dataKey="previous"
            name={previousLabel}
            stroke="var(--text-muted)"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={false}
            isAnimationActive={false}
          />
        )}
        <Line
          dataKey="current"
          name={currentLabel}
          stroke="var(--accent)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartBox>
  )
}

export function WeekdayChart({ totals }: { totals: number[] }) {
  const { t } = useTranslation('finances')
  // 1 January 2024 was a Monday.
  const data = totals.map((amount, i) => ({
    label: new Date(2024, 0, 1 + i).toLocaleDateString(activeDateLocale(), { weekday: 'short' }),
    amount,
  }))
  return (
    <ChartBox label={t('analytics.weekdays')}>
      <BarChart data={data} margin={margin}>
        {grid}
        <XAxis dataKey="label" {...xAxisProps} minTickGap={0} />
        <YAxis {...yAxisProps} />
        <Tooltip {...tooltipProps} cursor={barCursor} />
        <Bar
          dataKey="amount"
          name={t('overview.expenses')}
          fill="var(--accent)"
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartBox>
  )
}

export function NetWorthChart({ points }: { points: { at: number; value: number }[] }) {
  const { t } = useTranslation('finances')
  const date = (at: number, options: Intl.DateTimeFormatOptions) =>
    new Date(at).toLocaleDateString(activeDateLocale(), options)
  return (
    <ChartBox label={t('netWorth.trend')}>
      <LineChart data={points} margin={margin}>
        {grid}
        <XAxis
          dataKey="at"
          type="number"
          domain={['dataMin', 'dataMax']}
          tickFormatter={(at: number) => date(at, { day: 'numeric', month: 'short' })}
          {...xAxisProps}
          minTickGap={40}
        />
        {/* Not from zero: small changes of a large sum would disappear. */}
        <YAxis {...yAxisProps} width={72} tickFormatter={formatNumberPl} domain={['auto', 'auto']} />
        <Tooltip
          {...tooltipProps}
          labelFormatter={(at) => date(Number(at), { day: 'numeric', month: 'long', year: 'numeric' })}
        />
        {/* The value holds until the next recorded change, hence steps rather than a slope. */}
        <Line
          type="stepAfter"
          dataKey="value"
          name={t('netWorth.title')}
          stroke="var(--accent)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartBox>
  )
}
