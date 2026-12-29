import { afterEach, expect, it, vi } from 'vitest'
import { api, onApiAuthEvent } from './client'

const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status })

function setup(refresh: () => Promise<Response>) {
  let refreshed = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (!url.endsWith('/auth/refresh')) return refreshed ? reply(200, 'dane') : reply(401)
      const res = await refresh()
      refreshed = res.ok
      return res
    })
  )
  const loggedOut = vi.fn()
  return { loggedOut, stop: onApiAuthEvent(loggedOut) }
}

afterEach(() => vi.unstubAllGlobals())

it('extends the session without anyone noticing', async () => {
  const { loggedOut, stop } = setup(async () => reply(200))
  await expect(api('/todos')).resolves.toBe('dane')
  expect(loggedOut).not.toHaveBeenCalled()
  stop()
})

it('logs out when the session is over', async () => {
  const { loggedOut, stop } = setup(async () => reply(401))
  await expect(api('/todos')).rejects.toMatchObject({ status: 401 })
  expect(loggedOut).toHaveBeenCalledOnce()
  stop()
})

it.each([
  ['a restarting server', async () => reply(502)],
  ['no connection', async () => Promise.reject(new TypeError('Failed to fetch'))],
])('does not log out because of %s', async (_name, refresh) => {
  const { loggedOut, stop } = setup(refresh)
  await expect(api('/todos')).rejects.toMatchObject({ status: 503 })
  expect(loggedOut).not.toHaveBeenCalled()
  stop()
})
