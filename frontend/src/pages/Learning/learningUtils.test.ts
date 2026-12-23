import { describe, it, expect } from 'vitest'
import { serializeUpdate } from '../../lib/api/learningApi'
import { getCertificateStatus, getWeekDays } from './learningUtils'

describe('getWeekDays', () => {
  const sessions = [
    { date: '2026-12-20', minutes: 180 },
    { date: '2026-12-21', minutes: 30 },
    { date: '2026-12-21', minutes: 60 },
    { date: '2026-12-27', minutes: 45 },
  ]

  it('starts on Monday and leaves out the Sunday before', () => {
    const week = getWeekDays(sessions, '2026-12-21')
    expect(week.map((d) => d.minutes)).toEqual([90, 0, 0, 0, 0, 0, 45])
    expect(week[0].date).toBe('2026-12-21')
  })

  it('keeps Sunday in the week that it ends', () => {
    expect(getWeekDays(sessions, '2026-12-27')[0].date).toBe('2026-12-21')
  })
})

describe('getCertificateStatus', () => {
  it('is valid through the expiry day', () => {
    expect(getCertificateStatus({ expiryDate: '2026-12-21' }, '2026-12-21')).toEqual({ status: 'expiring', daysLeft: 0 })
    expect(getCertificateStatus({ expiryDate: '2026-12-20' }, '2026-12-21').status).toBe('expired')
  })

  it('uses the reminder set on the certificate', () => {
    const cert = { expiryDate: '2027-01-20', renewalReminderDays: 10 }
    expect(getCertificateStatus(cert, '2026-12-21').status).toBe('valid')
  })
})

describe('serializeUpdate', () => {
  it('sends null for a cleared field', () => {
    expect(serializeUpdate({ name: 'Node', nextLesson: undefined })).toBe('{"name":"Node","nextLesson":null}')
  })
})
