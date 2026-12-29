import jwt from 'jsonwebtoken'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getJwtSecret } from './config.js'
import { isPasswordCurrent, readRefreshToken, REMEMBERED_SESSION_S, signSession } from './session.js'

const user = { id: 'u1', email: 'a@b.pl', password: 'hash-1' }
const days = (n: number) => n * 24 * 60 * 60 * 1000

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', 'test-secret-that-is-at-least-32-characters')
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe('sessions', () => {
  it('a remembered session survives a long break, but not an endless one', () => {
    const { refreshToken } = signSession(user, true)
    vi.advanceTimersByTime(days(89))
    expect(readRefreshToken(refreshToken)).toMatchObject({ userId: 'u1', rememberMe: true })
    vi.advanceTimersByTime(days(2))
    expect(readRefreshToken(refreshToken)).toBeNull()
    expect(REMEMBERED_SESSION_S * 1000).toBe(days(90))
  })

  it('a session that is not remembered ends after a day', () => {
    const { refreshToken } = signSession(user, false)
    expect(readRefreshToken(refreshToken)?.rememberMe).toBe(false)
    vi.advanceTimersByTime(days(1) + 1000)
    expect(readRefreshToken(refreshToken)).toBeNull()
  })

  it('an access token cannot refresh a session', () => {
    expect(readRefreshToken(signSession(user, true).accessToken)).toBeNull()
    expect(readRefreshToken('nonsense')).toBeNull()
  })

  it('a new password ends earlier sessions', () => {
    const pwd = readRefreshToken(signSession(user, true).refreshToken)?.pwd
    expect(isPasswordCurrent(pwd, 'hash-1')).toBe(true)
    expect(isPasswordCurrent(pwd, 'hash-2')).toBe(false)
  })

  it('keeps sessions opened before the change', () => {
    const old = (expiresIn: '7d' | '24h') =>
      readRefreshToken(jwt.sign({ userId: 'u1', email: 'a@b.pl', typ: 'refresh' }, getJwtSecret(), { expiresIn }))
    expect(old('7d')).toMatchObject({ userId: 'u1', rememberMe: true })
    expect(old('24h')?.rememberMe).toBe(false)
    expect(isPasswordCurrent(old('7d')?.pwd, 'anything')).toBe(true)
  })
})
