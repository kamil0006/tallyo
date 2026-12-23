import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import '../../i18n'
import { FinanceRow } from './FinanceRow'
import { TransactionForm } from './TransactionForm'

vi.mock('./CategoryPicker', () => ({ CategoryPicker: () => null }))
// jsdom has no matchMedia.
vi.mock('../../hooks/useIsMobile', () => ({ useIsMobile: () => false }))

it('saves the name of a transaction with a capital first letter', async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  render(
    <TransactionForm
      type="expense"
      title="x"
      initial={{ name: 'żabka na rogu', amount: 12, date: '2026-12-23', paymentMethod: 'card' }}
      onSubmit={onSubmit}
      onClose={() => {}}
    />
  )
  fireEvent.submit(document.querySelector('form')!)
  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Żabka na rogu' })))
})

it('shows names saved in lower case with a capital first letter', () => {
  render(<FinanceRow marker="#fff" title="żabka" amount="12 zł" />)
  expect(screen.getByText('Żabka')).toBeTruthy()
})
