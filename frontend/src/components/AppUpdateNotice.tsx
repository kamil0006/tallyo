import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshCw, X } from 'lucide-react'
import { watchForUpdate } from '../lib/appUpdate'

/** Offers a reload instead of doing it alone, so nothing being typed is lost. */
export function AppUpdateNotice() {
  const { t } = useTranslation('common')
  const [ready, setReady] = useState(false)

  // The development server replaces the page by itself.
  useEffect(() => (import.meta.env.DEV ? undefined : watchForUpdate(() => setReady(true))), [])

  if (!ready) return null

  return (
    // Above the undo message and the timer, below the mobile menu (z-40) and open windows.
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-35 mx-auto flex max-w-md items-center gap-2 rounded-lg border border-(--accent)/50 bg-(--bg-card) py-2 pr-1 pl-4 shadow-xl shadow-black/40 lg:right-6 lg:left-auto lg:mx-0"
    >
      <p className="min-w-0 flex-1 text-(--text-primary)">{t('update.ready')}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-(--accent) px-4 text-sm font-medium text-(--bg-dark) transition-opacity hover:opacity-90"
      >
        <RefreshCw className="h-4 w-4" aria-hidden />
        {t('update.reload')}
      </button>
      <button
        type="button"
        onClick={() => setReady(false)}
        aria-label={t('update.later')}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-(--text-muted) transition-colors hover:text-(--text-primary)"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  )
}
