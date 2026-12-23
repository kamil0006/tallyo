import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLearning, type Course } from '../../../context/LearningContext'
import { todayYmd } from '../../../lib/localDate'
import { ChoiceField, FormActions, TextField } from '../LearningFields'
import { LearningModal } from '../LearningModal'

/** Adds a course, or edits the one given. */
export function CourseForm({ course, onClose }: { course?: Course; onClose: () => void }) {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  const [name, setName] = useState(course?.name ?? '')
  const [status, setStatus] = useState<Course['status']>(course?.status ?? 'w_trakcie')
  const [progress, setProgress] = useState(course ? String(course.progress) : '')
  const [nextLesson, setNextLesson] = useState(course?.nextLesson ?? '')
  const [platform, setPlatform] = useState(course?.platform ?? '')
  const [platformUrl, setPlatformUrl] = useState(course?.platformUrl ?? '')
  const [startedAt, setStartedAt] = useState(course?.startedAt ?? '')
  const [completedAt, setCompletedAt] = useState(course?.completedAt ?? '')
  if (!learning) return null

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const data: Omit<Course, 'id'> = {
      name: name.trim(),
      platform: platform.trim() || undefined,
      platformUrl: platformUrl.trim() || undefined,
      status,
      // 100% means completed, so a course in progress stops at 99.
      progress:
        status === 'ukonczony' ? 100 : status === 'zaplanowany' ? 0 : Math.min(99, parseInt(progress, 10) || 0),
      nextLesson: nextLesson.trim() || undefined,
      startedAt: startedAt || undefined,
      completedAt: status === 'ukonczony' ? completedAt || todayYmd() : undefined,
    }
    if (course) learning.updateCourse(course.id, data)
    else learning.addCourse(data)
    onClose()
  }

  return (
    <LearningModal onClose={onClose} title={course ? t('courses.editTitle') : t('courses.addCourse')}>
      <form onSubmit={submit} className="space-y-4">
        <TextField label={t('courses.name')} value={name} onChange={setName} required autoFocus />
        <ChoiceField
          label={t('courses.status')}
          value={status}
          onChange={setStatus}
          options={[
            { value: 'zaplanowany', label: t('courses.statusPlanned') },
            { value: 'w_trakcie', label: t('courses.statusInProgress') },
            { value: 'ukonczony', label: t('courses.statusCompleted') },
          ]}
        />
        {status === 'w_trakcie' && (
          <TextField
            label={t('courses.progressPercent')}
            inputMode="numeric"
            value={progress}
            onChange={(v) => setProgress(v.replace(/\D/g, ''))}
          />
        )}
        {status !== 'ukonczony' && (
          <TextField
            label={t('courses.nextLesson')}
            value={nextLesson}
            onChange={setNextLesson}
            placeholder={t('courses.nextLessonPlaceholder')}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t('courses.platform')} value={platform} onChange={setPlatform} />
          <TextField label={t('courses.platformUrl')} type="url" value={platformUrl} onChange={setPlatformUrl} />
          <TextField label={t('courses.startDate')} type="date" value={startedAt} onChange={setStartedAt} />
          {status === 'ukonczony' && (
            <TextField label={t('courses.completedDate')} type="date" value={completedAt} onChange={setCompletedAt} />
          )}
        </div>
        <FormActions
          submitLabel={course ? t('common.save') : t('courses.addCourse')}
          disabled={!name.trim()}
          onCancel={onClose}
        />
      </form>
    </LearningModal>
  )
}
