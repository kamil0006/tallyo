import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { Star } from 'lucide-react'
import {
  LearningEmpty,
  LearningGroup,
  LearningItem,
  LearningPageHeader,
  learningItemActionClass,
} from '../../components/learning/LearningList'
import { BookForm } from '../../components/learning/forms/BookForm'
import { useUndoDelete } from '../../components/learning/UndoToast'
import { useLearning, type Book, type ReadingStatus } from '../../context/LearningContext'
import { todayYmd } from '../../lib/localDate'
import { bookCategoryLabel, formatDay } from './learningUtils'

function Rating({ value }: { value: number }) {
  const { t } = useTranslation('learning')
  return (
    <span className="flex gap-0.5 text-(--warning)" role="img" aria-label={t('books.ratingAria', { rating: value })}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`h-3.5 w-3.5 ${n <= value ? 'fill-current' : 'opacity-35'}`} aria-hidden />
      ))}
    </span>
  )
}

export function LearningBooks() {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  /** Open form; an empty object means a new book. */
  const [form, setForm] = useState<{ book?: Book } | null>(null)
  const { pendingId, toast, scheduleDelete } = useUndoDelete<Book>(
    useCallback((id) => learning?.deleteBook(id), [learning])
  )
  if (!learning) return null

  const { updateBook } = learning
  const books = learning.books.filter((b) => b.id !== pendingId)

  const renderBook = (b: Book) => (
    <LearningItem
      key={b.id}
      title={b.title}
      badge={b.rating ? <Rating value={b.rating} /> : undefined}
      highlight={b.keyTakeaway}
      meta={[
        b.author,
        b.category && bookCategoryLabel(b.category, t),
        b.status === 'czytam' && b.startedAt && t('common.since', { date: formatDay(b.startedAt, t) }),
        b.finishedAt && t('common.completed', { date: formatDay(b.finishedAt, t) }),
        b.notes,
      ]}
      actions={
        b.status === 'chce_przeczytac' ? (
          <button
            type="button"
            onClick={() => updateBook(b.id, { status: 'czytam', startedAt: b.startedAt ?? todayYmd() })}
            className={learningItemActionClass}
          >
            {t('common.start')}
          </button>
        ) : b.status === 'czytam' ? (
          <button
            type="button"
            onClick={() => updateBook(b.id, { status: 'przeczytane', finishedAt: todayYmd() })}
            className={learningItemActionClass}
          >
            {t('books.markRead')}
          </button>
        ) : undefined
      }
      onEdit={() => setForm({ book: b })}
      onDelete={() => scheduleDelete(b, b.title)}
    />
  )

  const byStatus = (status: ReadingStatus) => books.filter((b) => b.status === status)
  const read = byStatus('przeczytane').sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))

  return (
    <div className="space-y-6">
      <LearningPageHeader title={t('layout.navBooks')} addLabel={t('books.addBook')} onAdd={() => setForm({})} />
      {books.length === 0 && <LearningEmpty>{t('books.emptyMessage')}</LearningEmpty>}
      <LearningGroup title={t('books.statusReading')} items={byStatus('czytam')} renderItem={renderBook} />
      <LearningGroup title={t('books.statusWantToRead')} items={byStatus('chce_przeczytac')} renderItem={renderBook} />
      <LearningGroup title={t('books.statusRead')} items={read} renderItem={renderBook} />
      {form && <BookForm book={form.book} onClose={() => setForm(null)} />}
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
