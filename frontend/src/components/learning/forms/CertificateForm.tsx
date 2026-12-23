import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLearning, type Certification } from '../../../context/LearningContext'
import { todayYmd } from '../../../lib/localDate'
import { FormActions, TextField } from '../LearningFields'
import { LearningModal } from '../LearningModal'

/** Adds a certificate, or edits the one given. */
export function CertificateForm({ certificate, onClose }: { certificate?: Certification; onClose: () => void }) {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  const [name, setName] = useState(certificate?.name ?? '')
  const [issuer, setIssuer] = useState(certificate?.issuer ?? '')
  const [date, setDate] = useState(certificate?.date ?? todayYmd())
  const [expiryDate, setExpiryDate] = useState(certificate?.expiryDate ?? '')
  const [reminderDays, setReminderDays] = useState(String(certificate?.renewalReminderDays ?? 90))
  const [url, setUrl] = useState(certificate?.url ?? '')
  const [verificationUrl, setVerificationUrl] = useState(certificate?.verificationUrl ?? '')
  if (!learning) return null

  const valid = !!name.trim() && !!issuer.trim() && !!date

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    const reminder = parseInt(reminderDays, 10)
    const data: Omit<Certification, 'id'> = {
      name: name.trim(),
      issuer: issuer.trim(),
      date,
      url: url.trim() || undefined,
      expiryDate: expiryDate || undefined,
      verificationUrl: verificationUrl.trim() || undefined,
      renewalReminderDays: Number.isNaN(reminder) ? undefined : Math.min(365, reminder),
    }
    if (certificate) learning.updateCertification(certificate.id, data)
    else learning.addCertification(data)
    onClose()
  }

  return (
    <LearningModal
      onClose={onClose}
      title={certificate ? t('certificates.editTitle') : t('certificates.addCertificate')}
    >
      <form onSubmit={submit} className="space-y-4">
        <TextField label={t('certificates.name')} value={name} onChange={setName} required autoFocus />
        <TextField label={t('certificates.issuer')} value={issuer} onChange={setIssuer} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t('certificates.obtainedDate')} type="date" value={date} onChange={setDate} required />
          <TextField label={t('certificates.expiryDate')} type="date" value={expiryDate} onChange={setExpiryDate} />
        </div>
        {expiryDate && (
          <TextField
            label={t('certificates.reminderDays')}
            inputMode="numeric"
            value={reminderDays}
            onChange={(v) => setReminderDays(v.replace(/\D/g, ''))}
          />
        )}
        <TextField label={t('certificates.certUrl')} type="url" value={url} onChange={setUrl} />
        <TextField
          label={t('certificates.verificationUrl')}
          type="url"
          value={verificationUrl}
          onChange={setVerificationUrl}
        />
        <FormActions
          submitLabel={certificate ? t('common.save') : t('certificates.addCertificate')}
          disabled={!valid}
          onCancel={onClose}
        />
      </form>
    </LearningModal>
  )
}
