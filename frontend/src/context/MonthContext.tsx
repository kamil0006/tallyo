import { createContext, useContext, useState, useMemo, type ReactNode } from 'react'

interface MonthContextType {
  selectedMonth: number
  selectedYear: number
  setSelectedMonth: (m: number) => void
  setSelectedYear: (y: number) => void
}

const MonthContext = createContext<MonthContextType | null>(null)

export function MonthProvider({ children }: { children: ReactNode }) {
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear())
  const value = useMemo(
    () => ({
      selectedMonth,
      selectedYear,
      setSelectedMonth,
      setSelectedYear,
    }),
    [selectedMonth, selectedYear]
  )

  return <MonthContext.Provider value={value}>{children}</MonthContext.Provider>
}

export function useMonth() {
  const ctx = useContext(MonthContext)
  return ctx
}

function parseDate(dateStr: string): { year: number; month: number } {
  const [y, m] = dateStr.split('T')[0].split('-').map(Number)
  return { year: y, month: m - 1 }
}

export function inMonth(dateStr: string, targetMonth: number, targetYear: number): boolean {
  const { year, month } = parseDate(dateStr)
  return month === targetMonth && year === targetYear
}
