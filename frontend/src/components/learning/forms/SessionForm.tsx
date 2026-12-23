import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLearning, type LearningSession, type SessionType } from '../../../context/LearningContext'
import { todayYmd } from '../../../lib/localDate'
import { SESSION_TYPE_OPTIONS, formatMinutes } from '../../../pages/Learning/learningUtils'
import { CategoryField, ChoiceField, FormActions, TextField } from '../LearningFields'
import { LearningModal } from '../LearningModal'
import { learningChipClass } from '../learningFormClasses'

const QUICK_MINUTES = [30, 60, 90, 120]

/** Adds a study session, or edits the one given. */
export function SessionForm({ session, onClose }: { session?: LearningSession; onClose: () => void }) {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  const [date, setDate] = useState(session?.date ?? todayYmd())
  const [minutes, setMinutes] = useState(session ? String(session.minutes) : '')
  const [topic, setTopic] = useState(session?.topic ?? '')
  const [type, setType] = useState<SessionType>(session?.type ?? 'inne')
  const [category, setCategory] = useState(session?.category ?? '')
  const [note, setNote] = useState(session?.note ?? '')
  if (!learning) return null

  const parsedMinutes = parseInt(minutes, 10)
  const valid = parsedMinutes > 0 && parsedMinutes <= 24 * 60 && !!date

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    const data = {
      date,
      minutes: parsedMinutes,
      topic: topic.trim() || t('time.defaultTopic'),
      type,
      category: category || undefined,
      note: note.trim() || undefined,
    }
    if (session) learning.updateSession(session.id, data)
    else learning.addSession(data)
    onClose()
  }

  // A category deleted since then still has to show on the session that uses it.
  const categories = [...new Set([...learning.sessionCategories, ...(category ? [category] : [])])]

  return (
    <LearningModal onClose={onClose} title={session ? t('time.editSessionTitle') : t('time.addSession')}>
      <form onSubmit={submit} className="space-y-4">
        <TextField
          label={t('time.topic')}
          value={topic}
          onChange={setTopic}
          placeholder={t('time.topicPlaceholder')}
          autoFocus
        />
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label={t('time.minutes')}
            inputMode="numeric"
            value={minutes}
            onChange={(v) => setMinutes(v.replace(/\D/g, ''))}
            placeholder={t('time.minutesPlaceholder')}
          />
          <TextField label={t('time.date')} type="date" value={date} onChange={setDate} />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('time.quickMinutesAria')}>
          {QUICK_MINUTES.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={parsedMinutes === m}
              onClick={() => setMinutes(String(m))}
              className={learningChipClass(parsedMinutes === m)}
            >
              {formatMinutes(m)}
            </button>
          ))}
        </div>
        <ChoiceField
          label={t('time.sessionType')}
          value={type}
          onChange={setType}
          options={SESSION_TYPE_OPTIONS.map((o) => ({ value: o.value, label: t(`sessionType.${o.value}`) }))}
        />
        <CategoryField
          value={category}
          onChange={setCategory}
          options={[
            { value: '', label: t('common.noCategory') },
            ...categories.map((c) => ({ value: c, label: c })),
          ]}
          custom={learning.sessionCategories}
          onAdd={learning.addSessionCategory}
          onRemove={learning.removeSessionCategory}
        />
        <TextField label={t('time.note')} value={note} onChange={setNote} />
        <FormActions
          submitLabel={session ? t('common.save') : t('time.addSession')}
          disabled={!valid}
          onCancel={onClose}
        />
      </form>
    </LearningModal>
  )
}
