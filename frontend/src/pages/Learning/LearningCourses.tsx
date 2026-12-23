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
import { CourseForm } from '../../components/learning/forms/CourseForm'
import { useUndoDelete } from '../../components/learning/UndoToast'
import { SafeExternalLink } from '../../components/SafeExternalLink'
import { useLearning, type Course } from '../../context/LearningContext'
import { todayYmd } from '../../lib/localDate'
import { formatDay } from './learningUtils'

export function LearningCourses() {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  /** Open form; an empty object means a new course. */
  const [form, setForm] = useState<{ course?: Course } | null>(null)
  const { pendingId, toast, scheduleDelete } = useUndoDelete<Course>(
    useCallback((id) => learning?.deleteCourse(id), [learning])
  )
  if (!learning) return null

  const { updateCourse } = learning
  const courses = learning.courses.filter((c) => c.id !== pendingId)

  const addProgress = (c: Course) => {
    const progress = Math.min(100, c.progress + 10)
    updateCourse(c.id, progress === 100 ? { progress, status: 'ukonczony', completedAt: todayYmd() } : { progress })
  }

  const renderAction = (c: Course) => {
    if (c.status === 'w_trakcie') {
      return (
        <button type="button" onClick={() => addProgress(c)} className={learningItemActionClass} title={t('courses.increment')}>
          +10%
        </button>
      )
    }
    if (c.status === 'zaplanowany') {
      return (
        <button
          type="button"
          onClick={() => updateCourse(c.id, { status: 'w_trakcie', startedAt: c.startedAt ?? todayYmd() })}
          className={learningItemActionClass}
        >
          {t('common.start')}
        </button>
      )
    }
    return (
      <button
        type="button"
        onClick={() => updateCourse(c.id, { status: 'w_trakcie', progress: 99, completedAt: undefined })}
        className={learningItemActionClass}
      >
        {t('courses.resume')}
      </button>
    )
  }

  const renderCourse = (c: Course) => (
    <LearningItem
      key={c.id}
      title={c.name}
      highlight={c.status !== 'ukonczony' && c.nextLesson ? t('common.next', { step: c.nextLesson }) : undefined}
      meta={[
        c.platform,
        c.status !== 'ukonczony' && c.startedAt && t('common.since', { date: formatDay(c.startedAt, t) }),
        c.completedAt && t('common.completed', { date: formatDay(c.completedAt, t) }),
      ]}
      progress={c.status === 'w_trakcie' ? c.progress : undefined}
      actions={
        <>
          {renderAction(c)}
          {c.platformUrl && (
            <SafeExternalLink href={c.platformUrl} className={learningItemLinkClass} title={t('courses.openCourse')}>
              <ExternalLink className="h-4 w-4" aria-hidden />
              <span className="sr-only">{t('courses.openCourse')}</span>
            </SafeExternalLink>
          )}
        </>
      }
      onEdit={() => setForm({ course: c })}
      onDelete={() => scheduleDelete(c, c.name)}
    />
  )

  const byStatus = (status: Course['status']) => courses.filter((c) => c.status === status)

  return (
    <div className="space-y-6">
      <LearningPageHeader
        title={t('layout.navCourses')}
        addLabel={t('courses.addCourse')}
        onAdd={() => setForm({})}
      />
      {courses.length === 0 && <LearningEmpty>{t('courses.emptyMessage')}</LearningEmpty>}
      <LearningGroup title={t('courses.groupInProgress')} items={byStatus('w_trakcie')} renderItem={renderCourse} />
      <LearningGroup title={t('courses.groupPlanned')} items={byStatus('zaplanowany')} renderItem={renderCourse} />
      <LearningGroup
        title={t('courses.groupCompleted')}
        items={byStatus('ukonczony')}
        renderItem={renderCourse}
        collapsed
      />
      {form && <CourseForm course={form.course} onClose={() => setForm(null)} />}
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
