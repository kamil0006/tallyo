import { useTranslation } from 'react-i18next'
import { useChartPeriod, type ChartPeriodType } from '../context/ChartPeriodContext'
import { useMonth } from '../context/MonthContext'
import { usePeriodOptions } from '../hooks/usePeriodOptions'
import type { Quarter } from '../lib/periodOptions'
import { PeriodDropdown } from './PeriodDropdown'

const selectClass =
  'min-h-[40px] shrink-0 cursor-pointer rounded-lg border border-(--border) bg-(--bg-card) px-3 py-2 font-display text-sm tracking-wide text-(--text-primary) transition-colors focus:border-(--accent) focus:outline-none'

interface ChartPeriodSelectorProps {
  /** Oldest year to choose from. */
  firstYear: number
  /** Uniform bar, e.g. "Period:", before the toggles */
  leadingLabel?: string
}

export function ChartPeriodSelector({ firstYear, leadingLabel }: ChartPeriodSelectorProps) {
  const { t } = useTranslation('common')
  const ctx = useChartPeriod()
  const monthCtx = useMonth()
  const { months, quarters, years } = usePeriodOptions(firstYear, ctx?.period.year ?? Infinity)
  if (!ctx) return null

  const { periodType, period, setPeriodType, setMonth, setQuarter, setYear } = ctx
  const monthNames = t('months', { returnObjects: true }) as string[]

  const handleTypeChange = (next: ChartPeriodType) => {
    if (next === 'month' && monthCtx) {
      setMonth(monthCtx.selectedMonth, monthCtx.selectedYear)
    }
    setPeriodType(next)
  }

  return (
    <div className="flex w-full max-w-full flex-wrap items-center gap-2">
      {leadingLabel ? (
        <span className="shrink-0 text-base text-(--text-muted) font-display tracking-wide">{leadingLabel}</span>
      ) : null}

      <label htmlFor="chart-period-type" className="sr-only">
        {t('periodRangeAria')}
      </label>
      <select
        id="chart-period-type"
        value={periodType}
        onChange={(e) => handleTypeChange(e.target.value as ChartPeriodType)}
        className={selectClass}
      >
        <option value="month">{t('periodMonth')}</option>
        <option value="quarter">{t('periodQuarter')}</option>
        <option value="year">{t('periodYear')}</option>
      </select>

      {period.type === 'month' ? (
        <PeriodDropdown
          id="chart-period-month"
          label={t('choosePeriodMonth')}
          options={months.map(({ month, year }) => ({
            key: `${month}-${year}`,
            year,
            short: monthNames[month],
            label: `${monthNames[month]} ${year}`,
          }))}
          value={`${period.month}-${period.year}`}
          onChange={(key) => {
            const [m, y] = key.split('-').map(Number)
            setMonth(m, y)
            monthCtx?.setSelectedMonth(m)
            monthCtx?.setSelectedYear(y)
          }}
          className={`${selectClass} min-w-[130px] !justify-between`}
        />
      ) : period.type === 'quarter' ? (
        <PeriodDropdown
          id="chart-period-quarter"
          label={t('choosePeriodQuarter')}
          options={quarters.map(({ quarter, year }) => ({
            key: `${quarter}-${year}`,
            year,
            short: `Q${quarter}`,
            label: `Q${quarter} ${year}`,
          }))}
          value={`${period.quarter}-${period.year}`}
          onChange={(key) => {
            const [q, y] = key.split('-').map(Number)
            setQuarter(q as Quarter, y)
          }}
          columns={4}
          className={`${selectClass} min-w-[110px] !justify-between`}
        />
      ) : (
        <>
          <label htmlFor="chart-period-year" className="sr-only">
            {t('choosePeriodYear')}
          </label>
          <select
            id="chart-period-year"
            value={period.year}
            onChange={(e) => setYear(Number(e.target.value))}
            className={`${selectClass} min-w-[90px]`}
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </>
      )}
    </div>
  )
}
