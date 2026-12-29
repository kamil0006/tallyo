import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { watchForUpdate } from './appUpdate'

const update = vi.fn().mockResolvedValue(undefined)
let sw: EventTarget & { controller: object | null; getRegistration: () => Promise<object> }

function setup(controller: object | null) {
  sw = Object.assign(new EventTarget(), { controller, getRegistration: async () => ({ update }) })
  vi.stubGlobal('navigator', { serviceWorker: sw })
  const onReady = vi.fn()
  return { onReady, stop: watchForUpdate(onReady) }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  update.mockClear()
})

it('says nothing on the first visit, only about later versions', () => {
  const { onReady, stop } = setup(null)
  sw.dispatchEvent(new Event('controllerchange'))
  expect(onReady).not.toHaveBeenCalled()
  sw.dispatchEvent(new Event('controllerchange'))
  expect(onReady).toHaveBeenCalledOnce()
  stop()
})

it('announces a new version on a page that runs an older one', () => {
  const { onReady, stop } = setup({})
  sw.dispatchEvent(new Event('controllerchange'))
  expect(onReady).toHaveBeenCalledOnce()
  stop()
  sw.dispatchEvent(new Event('controllerchange'))
  expect(onReady).toHaveBeenCalledOnce()
})

it('looks for a new version while the app stays open', async () => {
  const { stop } = setup({})
  await vi.advanceTimersByTimeAsync(29 * 60 * 1000)
  document.dispatchEvent(new Event('visibilitychange'))
  expect(update).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(60 * 1000)
  expect(update).toHaveBeenCalledOnce()
  stop()
})
