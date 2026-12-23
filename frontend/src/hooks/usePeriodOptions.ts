import { useEffect, useMemo, useState } from 'react'
import { buildPeriodOptions, currentMonthIndex } from '../lib/periodOptions'

/** Index of the current month, updated when a new month starts while the app is open. */
function useCurrentMonthIndex(): number {
  const [index, setIndex] = useState(() => currentMonthIndex())
  useEffect(() => {
    const update = () => setIndex(currentMonthIndex())
    const id = setInterval(update, 60_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return index
}

/**
 * Periods to choose from. `selectedYear` stays on the list even without entries in it,
 * because the selection is shared between pages with different data.
 */
export function usePeriodOptions(firstYear: number, selectedYear: number) {
  const currentIndex = useCurrentMonthIndex()
  const from = Math.min(firstYear, selectedYear)
  return useMemo(() => buildPeriodOptions(from, currentIndex), [from, currentIndex])
}
