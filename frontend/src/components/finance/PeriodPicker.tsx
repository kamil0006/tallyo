import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useChartPeriod, type ChartPeriodType } from '../../context/ChartPeriodContext'
import { useMonth } from '../../context/MonthContext'
import { useFinanceFirstYear } from '../../hooks/useFinanceData'
import { usePeriodOptions } from '../../hooks/usePeriodOptions'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import { activeDateLocale } from '../../lib/localDate'
import { PeriodDropdown } from '../PeriodDropdown'
import { learningChipClass } from '../learning/learningFormClasses'

type StepperProps = {
  /** Newest first. */
  keys: string[]
  value: string
  onChange: (index: number) => void
  /** The list to jump with. */
  children: ReactNode
}

const listClass =
  'min-w-0 flex-1 cursor-pointer bg-(--bg-card) px-2 text-base font-medium text-(--text-primary) focus-visible:outline-2 focus-visible:outline-(--accent) sm:w-44'

/** Arrows around a list: step through it, or open it to jump. */
function Stepper({ keys, value, onChange, children }: StepperProps) {
  const { t } = useTranslation('finances')
  const index = keys.indexOf(value)
  const arrowClass =
    'flex w-11 shrink-0 items-center justify-center text-(--text-muted) transition-colors hover:text-(--text-primary) disabled:opacity-30'

  return (
    <div className="flex min-h-11 items-stretch rounded-lg border border-(--border) bg-(--bg-card) max-sm:w-full">
      <button
        type="button"
        className={arrowClass}
        disabled={index >= keys.length - 1}
        onClick={() => onChange(index + 1)}
        aria-label={t('period.earlier')}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      {children}
      <button
        type="button"
        className={arrowClass}
        disabled={index <= 0}
        onClick={() => onChange(index - 1)}
        aria-label={t('period.later')}
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  )
}

export function MonthPicker() {
  const { t } = useTranslation('common')
  const month = useMonth()
  const chart = useChartPeriod()
  const { months } = usePeriodOptions(useFinanceFirstYear(), month?.selectedYear ?? Infinity)
  if (!month) return null

  const monthNames = t('months', { returnObjects: true }) as string[]
  const options = months.map((o) => ({
    key: `${o.year}-${o.month}`,
    year: o.year,
    short: monthNames[o.month],
    label: capitalizeFirstPl(
      new Date(o.year, o.month, 1).toLocaleDateString(activeDateLocale(), { month: 'long', year: 'numeric' })
    ),
  }))

  const keys = options.map((o) => o.key)
  const value = `${month.selectedYear}-${month.selectedMonth}`
  const select = (i: number) => {
    const next = months[i]
    month.setSelectedMonth(next.month)
    month.setSelectedYear(next.year)
    chart?.setMonth(next.month, next.year)
  }

  return (
    <Stepper keys={keys} value={value} onChange={select}>
      <PeriodDropdown
        label={t('choosePeriodMonth')}
        options={options}
        value={value}
        onChange={(key) => select(keys.indexOf(key))}
        className={listClass}
      />
    </Stepper>
  )
}

/** Month, quarter or year. The month is shared with the other Finances pages. */
export function PeriodPicker() {
  const { t } = useTranslation('common')
  const chart = useChartPeriod()
  const month = useMonth()
  const { quarters, years } = usePeriodOptions(useFinanceFirstYear(), chart?.period.year ?? Infinity)
  if (!chart) return null

  const quarterKeys = quarters.map((q) => `${q.year}-${q.quarter}`)
  const quarterValue = chart.period.type === 'quarter' ? `${chart.period.year}-${chart.period.quarter}` : ''
  const selectQuarter = (i: number) => chart.setQuarter(quarters[i].quarter, quarters[i].year)
  const types: { type: ChartPeriodType; label: string }[] = [
    { type: 'month', label: t('periodMonth') },
    { type: 'quarter', label: t('periodQuarter') },
    { type: 'year', label: t('periodYear') },
  ]

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label={t('periodRangeAria')} className="flex gap-2">
        {types.map(({ type, label }) => (
          <button
            key={type}
            type="button"
            aria-pressed={chart.periodType === type}
            onClick={() => {
              if (type === 'month' && month) chart.setMonth(month.selectedMonth, month.selectedYear)
              chart.setPeriodType(type)
            }}
            className={`${learningChipClass(chart.periodType === type)} min-h-11`}
          >
            {label}
          </button>
        ))}
      </div>
      {chart.period.type === 'month' && <MonthPicker />}
      {chart.period.type === 'quarter' && (
        <Stepper keys={quarterKeys} value={quarterValue} onChange={selectQuarter}>
          <PeriodDropdown
            label={t('choosePeriodQuarter')}
            options={quarters.map((q, i) => ({
              key: quarterKeys[i],
              year: q.year,
              short: `Q${q.quarter}`,
              label: `Q${q.quarter} ${q.year}`,
            }))}
            value={quarterValue}
            onChange={(key) => selectQuarter(quarterKeys.indexOf(key))}
            columns={4}
            className={listClass}
          />
        </Stepper>
      )}
      {chart.period.type === 'year' && (
        <Stepper keys={years.map(String)} value={String(chart.period.year)} onChange={(i) => chart.setYear(years[i])}>
          <select
            aria-label={t('choosePeriodYear')}
            value={chart.period.year}
            onChange={(e) => chart.setYear(Number(e.target.value))}
            className={`${listClass} appearance-none text-center [text-align-last:center]`}
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </Stepper>
      )}
    </div>
  )
}
