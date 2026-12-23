export type PaymentMethod = 'card' | 'cash'

export const PAYMENT_METHODS: PaymentMethod[] = ['card', 'cash']

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'card' || value === 'cash'
}
