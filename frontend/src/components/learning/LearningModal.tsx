import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { ModalShell } from '../ModalShell'

type LearningModalProps = {
  onClose: () => void
  title: string
  children: ReactNode
  maxWidth?: string
}

/** Dialog for adding and editing: centred on desktop, a bottom sheet on phones. */
export function LearningModal({
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: LearningModalProps) {
  const { t } = useTranslation('learning')
  useEscapeKey(onClose)

  return (
    <ModalShell isOpen onClose={onClose} maxWidth={maxWidth} padding="px-4 pt-2 pb-4 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3 sm:mb-5">
        <h2 className="text-lg font-semibold text-(--text-primary)">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-lg p-2 text-(--text-muted) hover:bg-(--bg-card-hover) hover:text-(--text-primary)"
          aria-label={t('common.close')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </ModalShell>
  )
}
