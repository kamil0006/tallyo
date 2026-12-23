import { useTranslation } from 'react-i18next'
import { useQuickAdd } from '../context/QuickAddContext'
import { useFinanceTransactionSubmit } from '../hooks/useFinanceTransactionSubmit'
import { TransactionForm } from './finance/TransactionForm'

/** Adding income or an expense — from Finances and from the keyboard shortcuts (e.g. Ctrl+E). */
export function GlobalQuickTransaction() {
  const { t } = useTranslation('finances')
  const { transactionType, closeTransaction } = useQuickAdd()
  const { submit } = useFinanceTransactionSubmit()
  if (!transactionType) return null

  return (
    <TransactionForm
      key={transactionType}
      type={transactionType}
      title={t(transactionType === 'income' ? 'transactions.newIncome' : 'transactions.newExpense')}
      onSubmit={(data) => submit(transactionType, data)}
      onClose={closeTransaction}
    />
  )
}
