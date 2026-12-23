import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useQuickAdd } from '../../context/QuickAddContext'
import { learningPrimaryBtnClass, learningSecondaryBtnClass } from '../learning/learningFormClasses'

/** Top of the pages about a month: the period on the left, adding on the right. */
export function FinanceToolbar({ children }: { children: ReactNode }) {
  const { t } = useTranslation('finances')
  const { openTransaction } = useQuickAdd()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {children}
      <div className="flex gap-2 max-sm:w-full max-sm:flex-row-reverse">
        <button
          type="button"
          onClick={() => openTransaction('income')}
          className={`${learningSecondaryBtnClass} max-sm:flex-1 max-sm:px-2`}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden />
          {t('transactions.addIncome')}
        </button>
        <button
          type="button"
          onClick={() => openTransaction('expense')}
          className={`${learningPrimaryBtnClass} max-sm:flex-1 max-sm:px-2`}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden />
          {t('transactions.addExpense')}
        </button>
      </div>
    </div>
  )
}
