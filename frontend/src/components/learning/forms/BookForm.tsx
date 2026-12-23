import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLearning, type Book, type ReadingStatus } from '../../../context/LearningContext'
import { DEFAULT_BOOK_CATEGORIES, bookCategoryLabel } from '../../../pages/Learning/learningUtils'
import { CategoryField, ChoiceField, Field, FormActions, TextField } from '../LearningFields'
import { LearningModal } from '../LearningModal'
import { learningFieldClass } from '../learningFormClasses'

/** Adds a book, or edits the one given. */
export function BookForm({ book, onClose }: { book?: Book; onClose: () => void }) {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  const [title, setTitle] = useState(book?.title ?? '')
  const [author, setAuthor] = useState(book?.author ?? '')
  const [category, setCategory] = useState(book?.category ?? '')
  const [status, setStatus] = useState<ReadingStatus>(book?.status ?? 'chce_przeczytac')
  const [startedAt, setStartedAt] = useState(book?.startedAt ?? '')
  const [finishedAt, setFinishedAt] = useState(book?.finishedAt ?? '')
  const [rating, setRating] = useState(book?.rating ? String(book.rating) : '')
  const [keyTakeaway, setKeyTakeaway] = useState(book?.keyTakeaway ?? '')
  const [notes, setNotes] = useState(book?.notes ?? '')
  if (!learning) return null

  const read = status === 'przeczytane'
  const started = status !== 'chce_przeczytac'
  const categories = [
    ...new Set([...DEFAULT_BOOK_CATEGORIES, ...learning.bookCategories, ...(category ? [category] : [])]),
  ]

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const data: Omit<Book, 'id'> = {
      title: title.trim(),
      author: author.trim() || undefined,
      category: category || 'Inne',
      status,
      startedAt: (started && startedAt) || undefined,
      finishedAt: (read && finishedAt) || undefined,
      rating: read && rating ? parseInt(rating, 10) : undefined,
      keyTakeaway: keyTakeaway.trim() || undefined,
      notes: notes.trim() || undefined,
    }
    if (book) learning.updateBook(book.id, data)
    else learning.addBook(data)
    onClose()
  }

  return (
    <LearningModal onClose={onClose} title={book ? t('books.editTitle') : t('books.addBook')}>
      <form onSubmit={submit} className="space-y-4">
        <TextField label={t('books.title')} value={title} onChange={setTitle} required autoFocus />
        <TextField label={t('books.author')} value={author} onChange={setAuthor} />
        <ChoiceField
          label={t('books.status')}
          value={status}
          onChange={setStatus}
          options={[
            { value: 'chce_przeczytac', label: t('books.statusWantToRead') },
            { value: 'czytam', label: t('books.statusReading') },
            { value: 'przeczytane', label: t('books.statusRead') },
          ]}
        />
        {started && (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={t('books.startDate')} type="date" value={startedAt} onChange={setStartedAt} />
            {read && (
              <TextField label={t('books.finishDate')} type="date" value={finishedAt} onChange={setFinishedAt} />
            )}
          </div>
        )}
        {read && (
          <>
            <ChoiceField
              label={t('books.rating')}
              value={rating}
              // A second tap on the same rating clears it.
              onChange={(v) => setRating((prev) => (prev === v ? '' : v))}
              options={['1', '2', '3', '4', '5'].map((n) => ({ value: n, label: n }))}
            />
            <TextField
              label={t('books.keyTakeaway')}
              value={keyTakeaway}
              onChange={setKeyTakeaway}
              placeholder={t('books.keyTakeawayPlaceholder')}
            />
          </>
        )}
        <CategoryField
          value={category}
          onChange={setCategory}
          options={categories.map((c) => ({ value: c, label: bookCategoryLabel(c, t) }))}
          custom={learning.bookCategories}
          onAdd={learning.addBookCategory}
          onRemove={learning.removeBookCategory}
        />
        <Field label={t('books.notes')}>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder={t('books.notesPlaceholder')}
            className={learningFieldClass}
          />
        </Field>
        <FormActions
          submitLabel={book ? t('common.save') : t('books.addBook')}
          disabled={!title.trim()}
          onCancel={onClose}
        />
      </form>
    </LearningModal>
  )
}
