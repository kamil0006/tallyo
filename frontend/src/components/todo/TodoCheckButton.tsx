import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/** The circle that ticks a task off, and back on. */
export function TodoCheckButton({ done, name, onToggle }: { done: boolean; name: string; onToggle: () => void }) {
  const { t } = useTranslation('todo')
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={t(done ? 'markOpen' : 'markDone', { name })}
      className="group shrink-0 p-2.5"
    >
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
          done
            ? 'border-(--positive) bg-(--positive) text-(--bg-dark)'
            : 'border-(--text-muted)/50 group-hover:border-(--positive)'
        }`}
      >
        {done && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}
      </span>
    </button>
  )
}
