import { describe, it, expect } from 'vitest'
import { isPaymentMethod } from './paymentMethod'

describe('isPaymentMethod', () => {
  it('accepts card and cash', () => {
    expect(isPaymentMethod('card')).toBe(true)
    expect(isPaymentMethod('cash')).toBe(true)
  })

  it('rejects anything else', () => {
    expect(isPaymentMethod('blik')).toBe(false)
    expect(isPaymentMethod(null)).toBe(false)
    expect(isPaymentMethod(undefined)).toBe(false)
    expect(isPaymentMethod(123)).toBe(false)
  })
})
