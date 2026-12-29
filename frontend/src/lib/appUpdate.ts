/**
 * A new version is downloaded in the background and takes over the browser copy, but the open page
 * keeps running the old one until it is reloaded.
 */

const CHECK_INTERVAL_MS = 30 * 60 * 1000
const RELOAD_GUARD_KEY = 'tallyo_reloaded_for_update'
const RELOAD_GUARD_MS = 60 * 1000

/** Calls back when the open page is older than the downloaded version. Returns the cleanup. */
export function watchForUpdate(onReady: () => void): () => void {
  const sw = navigator.serviceWorker
  if (!sw) return () => {}

  // Without a controller this is the very first visit: there is nothing older to replace.
  let hadController = sw.controller !== null
  const onChange = () => {
    if (hadController) onReady()
    hadController = true
  }

  // Browsers look for a new version only when a page opens, and an installed app can stay open for days.
  let lastCheck = Date.now()
  const check = () => {
    if (document.visibilityState !== 'visible' || Date.now() - lastCheck < CHECK_INTERVAL_MS) return
    lastCheck = Date.now()
    sw.getRegistration()
      .then((registration) => registration?.update())
      .catch(() => {})
  }

  sw.addEventListener('controllerchange', onChange)
  document.addEventListener('visibilitychange', check)
  const timer = window.setInterval(check, CHECK_INTERVAL_MS)
  return () => {
    sw.removeEventListener('controllerchange', onChange)
    document.removeEventListener('visibilitychange', check)
    window.clearInterval(timer)
  }
}

/** Pages not opened yet are gone from the server after an update; reloading gets the new ones instead of an error. */
export function reloadWhenPageIsGone() {
  window.addEventListener('vite:preloadError', (event) => {
    const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? 0)
    if (!navigator.onLine || Date.now() - last < RELOAD_GUARD_MS) return
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()))
    event.preventDefault()
    window.location.reload()
  })
}
