import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { ExternalLink } from 'lucide-react'
import {
  LearningEmpty,
  LearningGroup,
  LearningItem,
  LearningPageHeader,
  learningItemActionClass,
  learningItemLinkClass,
} from '../../components/learning/LearningList'
import { CertificateForm } from '../../components/learning/forms/CertificateForm'
import { useUndoDelete } from '../../components/learning/UndoToast'
import { SafeExternalLink } from '../../components/SafeExternalLink'
import { useLearning, type Certification } from '../../context/LearningContext'
import { formatDay, getCertificateStatus, type CertificateStatus } from './learningUtils'

export function LearningCertificates() {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  /** Open form; an empty object means a new certificate. */
  const [form, setForm] = useState<{ certificate?: Certification } | null>(null)
  const { pendingId, toast, scheduleDelete } = useUndoDelete<Certification>(
    useCallback((id) => learning?.deleteCertification(id), [learning])
  )
  if (!learning) return null

  const certificates = learning.certifications
    .filter((c) => c.id !== pendingId)
    .sort((a, b) => b.date.localeCompare(a.date))
  const byStatus = (status: CertificateStatus) =>
    certificates.filter((c) => getCertificateStatus(c).status === status)

  const renderCertificate = (c: Certification) => {
    const { status, daysLeft } = getCertificateStatus(c)
    return (
      <LearningItem
        key={c.id}
        title={c.name}
        badge={
          status === 'expiring' ? (
            <span className="rounded-md bg-(--warning)/15 px-2 py-0.5 text-xs text-(--warning)">
              {t('certificates.expiringIn', { count: daysLeft ?? 0 })}
            </span>
          ) : undefined
        }
        meta={[
          c.issuer,
          t('certificates.obtained', { date: formatDay(c.date, t) }),
          c.expiryDate &&
            t(status === 'expired' ? 'certificates.expiredLabel' : 'certificates.validUntilLabel', {
              date: formatDay(c.expiryDate, t),
            }),
        ]}
        actions={
          <>
            {c.verificationUrl && (
              <SafeExternalLink href={c.verificationUrl} className={learningItemActionClass}>
                {t('certificates.verify')}
              </SafeExternalLink>
            )}
            {c.url && (
              <SafeExternalLink href={c.url} className={learningItemLinkClass} title={t('certificates.openCertificate')}>
                <ExternalLink className="h-4 w-4" aria-hidden />
                <span className="sr-only">{t('certificates.openCertificate')}</span>
              </SafeExternalLink>
            )}
          </>
        }
        onEdit={() => setForm({ certificate: c })}
        onDelete={() => scheduleDelete(c, c.name)}
      />
    )
  }

  return (
    <div className="space-y-6">
      <LearningPageHeader
        title={t('layout.navCertificates')}
        addLabel={t('certificates.addCertificate')}
        onAdd={() => setForm({})}
      />
      {certificates.length === 0 && <LearningEmpty>{t('certificates.emptyMessage')}</LearningEmpty>}
      <LearningGroup title={t('certificates.groupExpiring')} items={byStatus('expiring')} renderItem={renderCertificate} />
      <LearningGroup title={t('certificates.groupValid')} items={byStatus('valid')} renderItem={renderCertificate} />
      <LearningGroup title={t('certificates.groupExpired')} items={byStatus('expired')} renderItem={renderCertificate} />
      {form && <CertificateForm certificate={form.certificate} onClose={() => setForm(null)} />}
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
