import { createContext, useContext, useState, useMemo, type ReactNode } from 'react'

export type ChartPeriodType = 'month' | 'quarter' | 'year'

export interface ChartPeriodMonth {
  type: 'month'
  month: number
  year: number
}

export interface ChartPeriodQuarter {
  type: 'quarter'
  quarter: 1 | 2 | 3 | 4
  year: number
}

export interface ChartPeriodYear {
  type: 'year'
  year: number
}

export type ChartPeriod = ChartPeriodMonth | ChartPeriodQuarter | ChartPeriodYear

interface ChartPeriodContextType {
  periodType: ChartPeriodType
  period: ChartPeriod
  setPeriodType: (t: ChartPeriodType) => void
  setMonth: (month: number, year: number) => void
  setQuarter: (quarter: 1 | 2 | 3 | 4, year: number) => void
  setYear: (year: number) => void
}

const ChartPeriodContext = createContext<ChartPeriodContextType | null>(null)

export function ChartPeriodProvider({ children }: { children: ReactNode }) {
  const [periodType, setPeriodType] = useState<ChartPeriodType>('month')
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear())
  const [selectedQuarter, setSelectedQuarter] = useState<1 | 2 | 3 | 4>(() => {
    const m = new Date().getMonth()
    return (Math.floor(m / 3) + 1) as 1 | 2 | 3 | 4
  })
  const [selectedQuarterYear, setSelectedQuarterYear] = useState(() => new Date().getFullYear())
  const [selectedYearOnly, setSelectedYearOnly] = useState(() => new Date().getFullYear())
  const period: ChartPeriod = useMemo(() => {
    if (periodType === 'month') {
      return { type: 'month', month: selectedMonth, year: selectedYear }
    }
    if (periodType === 'quarter') {
      return { type: 'quarter', quarter: selectedQuarter, year: selectedQuarterYear }
    }
    return { type: 'year', year: selectedYearOnly }
  }, [periodType, selectedMonth, selectedYear, selectedQuarter, selectedQuarterYear, selectedYearOnly])

  const value = useMemo(
    () => ({
      periodType,
      period,
      setPeriodType,
      setMonth: (month: number, year: number) => {
        setSelectedMonth(month)
        setSelectedYear(year)
      },
      setQuarter: (quarter: 1 | 2 | 3 | 4, year: number) => {
        setSelectedQuarter(quarter)
        setSelectedQuarterYear(year)
      },
      setYear: (year: number) => {
        setSelectedYearOnly(year)
      },
    }),
    [periodType, period]
  )

  return <ChartPeriodContext.Provider value={value}>{children}</ChartPeriodContext.Provider>
}

export function useChartPeriod() {
  const ctx = useContext(ChartPeriodContext)
  return ctx
}

export function getMonthsInQuarter(q: 1 | 2 | 3 | 4, year: number): { month: number; year: number }[] {
  const startMonth = (q - 1) * 3
  return [
    { month: startMonth, year },
    { month: startMonth + 1, year },
    { month: startMonth + 2, year },
  ]
}
