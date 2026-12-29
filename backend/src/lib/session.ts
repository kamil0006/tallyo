import { createHash } from 'node:crypto'
import jwt from 'jsonwebtoken'
import type { AuthPayload } from '../middleware/auth.js'
import { getJwtSecret } from './config.js'

const DAY_S = 24 * 60 * 60
const ACCESS_TTL_S = 60 * 60
/** Counted from the last visit, because every refresh issues a new token. */
export const REMEMBERED_SESSION_S = 90 * DAY_S
const SHORT_SESSION_S = DAY_S

type SessionUser = { id: string; email: string; password: string }

type RefreshPayload = AuthPayload & {
  remember?: boolean
  /** Changes with the password, so a password reset ends the sessions opened before it. */
  pwd?: string
  iat: number
  exp: number
}

function passwordMark(passwordHash: string): string {
  return createHash('sha256').update(passwordHash).digest('base64url').slice(0, 16)
}

export function signSession(user: SessionUser, rememberMe: boolean) {
  const base = { userId: user.id, email: user.email }
  const sign = (payload: object, expiresIn: number) =>
    jwt.sign(payload, getJwtSecret(), { expiresIn, algorithm: 'HS256' })
  return {
    accessToken: sign({ ...base, typ: 'access' }, ACCESS_TTL_S),
    refreshToken: sign(
      { ...base, typ: 'refresh', remember: rememberMe, pwd: passwordMark(user.password) },
      rememberMe ? REMEMBERED_SESSION_S : SHORT_SESSION_S
    ),
  }
}

/** Returns null for a token that is invalid or expired. */
export function readRefreshToken(token: string): { userId: string; rememberMe: boolean; pwd?: string } | null {
  try {
    const payload = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] }) as RefreshPayload
    if (payload.typ !== 'refresh') return null
    return {
      userId: payload.userId,
      // Tokens from before this field: remembered ones were valid for 7 days, the others for one.
      rememberMe: payload.remember ?? payload.exp - payload.iat > SHORT_SESSION_S,
      pwd: payload.pwd,
    }
  } catch {
    return null
  }
}

/** Tokens from before the mark existed are accepted; they expire within 7 days. */
export function isPasswordCurrent(pwd: string | undefined, passwordHash: string): boolean {
  return pwd === undefined || pwd === passwordMark(passwordHash)
}
