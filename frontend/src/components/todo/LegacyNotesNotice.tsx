import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { useAuthenticatedQueryEnabled } from '../../hooks/useAuthenticatedQueryEnabled'
import { notesApi, todosApi } from '../../lib/api'
import { isNoteFinished, noteToTodoText } from '../../lib/legacyNotes'
import { queryKeys } from '../../lib/queryKeys'
import { learningSecondaryBtnClass } from '../learning/learningFormClasses'

/** Offers to turn notes left from the former Notes section into tasks. Gone once there are none. */
export function LegacyNotesNotice() {
  const { t } = useTranslation('todo')
  const { isDemoMode, user } = useAuth()
  const userId = user?.id ?? ''
  const enabled = useAuthenticatedQueryEnabled() && !isDemoMode && !!userId
  const queryClient = useQueryClient()
  const notesKey = queryKeys.notes(userId)
  const { data } = useQuery({ queryKey: notesKey, queryFn: notesApi.getAll, enabled })
  const [status, setStatus] = useState<'idle' | 'moving' | 'error'>('idle')

  const notes = (data ?? []).filter((n) => !n.archivedAt)
  if (notes.length === 0) return null

  const move = async () => {
    setStatus('moving')
    try {
      for (const note of notes) {
        const todo = await todosApi.create({ text: noteToTodoText(note, t('noteUntitled')) })
        // Archived rather than deleted, so the original stays in the database and in backups.
        await notesApi.archive(note.id)
        if (isNoteFinished(note)) await todosApi.update(todo.id, { done: true })
      }
      setStatus('idle')
    } catch {
      setStatus('error')
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: notesKey }),
      queryClient.invalidateQueries({ queryKey: queryKeys.todos(userId) }),
    ])
  }

  return (
    <section className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg border border-(--border) bg-(--bg-card) p-4">
      <div className="min-w-0 flex-1 basis-72">
        <p className="font-medium text-(--text-primary)">{t('notes', { count: notes.length })}</p>
        <p className="mt-0.5 text-sm text-(--text-muted)">{t('notesDesc')}</p>
        {status === 'error' && (
          <p role="alert" className="mt-1 text-sm text-(--danger)">
            {t('notesError')}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => void move()}
        disabled={status === 'moving'}
        className={learningSecondaryBtnClass}
      >
        {status === 'moving' ? t('notesMoving') : t('notesMove')}
      </button>
    </section>
  )
}
