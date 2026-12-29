import { describe, expect, it } from 'vitest'
import { eventBackupSchema } from './backupSchemas.js'
import { recurrenceData } from './eventSchemas.js'

const none = { recurrenceType: null, recurrenceInterval: null, recurrenceUnit: null, recurrenceUntil: null }

describe('recurrenceData', () => {
  it('leaves the rule alone when it is not sent', () => {
    expect(recurrenceData({})).toEqual({})
  })
  it('clears the whole rule', () => {
    expect(recurrenceData({ recurrenceType: null })).toEqual(none)
    expect(recurrenceData({ recurrenceType: 'none', recurrenceInterval: 3 })).toEqual(none)
  })
  it('keeps the interval only for custom repeats', () => {
    expect(recurrenceData({ recurrenceType: 'weekly', recurrenceInterval: 3, recurrenceUntil: '2027-01-31' })).toEqual({
      ...none,
      recurrenceType: 'weekly',
      recurrenceUntil: new Date('2027-01-31'),
    })
    expect(recurrenceData({ recurrenceType: 'custom', recurrenceInterval: 3, recurrenceUnit: 'month' })).toMatchObject({
      recurrenceInterval: 3,
      recurrenceUnit: 'month',
    })
  })
})

it('a backup keeps the repeats, and older files without them still work', () => {
  const event = { id: 'e1', title: 'Trening', date: '2026-12-01', createdAt: '2026-12-01' }
  expect(eventBackupSchema.safeParse(event).success).toBe(true)
  expect(eventBackupSchema.parse({ ...event, recurrenceType: 'weekly', recurrenceUntil: '2027-01-31' })).toMatchObject({
    recurrenceType: 'weekly',
    recurrenceUntil: new Date('2027-01-31'),
  })
})
