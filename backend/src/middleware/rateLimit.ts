import rateLimit from 'express-rate-limit'

/** Checking or extending a session happens on every page load, so it does not count as a login attempt. */
const SESSION_PATHS = ['/me', '/refresh', '/logout']

export const authRateLimiter = rateLimit({
  skip: (req) => SESSION_PATHS.includes(req.path),
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Zbyt wiele prób logowania. Spróbuj ponownie za chwilę.' },
})

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Zbyt wiele żądań. Zwolnij tempo i spróbuj ponownie.' },
})
