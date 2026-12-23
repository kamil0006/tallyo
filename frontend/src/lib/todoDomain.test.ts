import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NoteDto } from './api/notesApi'
import { noteToTodoText } from './legacyNotes'
import { groupTodos, joinTodoText, splitTodoText, type TodoItem } from './todoDomain'
import { parseQuickTodoInput } from './todoQuickParse'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 21, 10))
})
afterEach(() => vi.useRealTimers())

describe('parseQuickTodoInput', () => {
  it('reads date, time, area and importance', () => {
    expect(parseQuickTodoInput('Zapłacić rachunki jutro o 9:30 #finanse !')).toEqual({
      text: 'Zapłacić rachunki',
      dueDate: '2026-12-22',
      dueTime: '09:30',
      priority: 'high',
      category: 'finanse',
    })
  })

  it('recognises "dziś" at the end and English words', () => {
    expect(parseQuickTodoInput('Kupić mleko dziś')).toMatchObject({ text: 'Kupić mleko', dueDate: '2026-12-21' })
    expect(parseQuickTodoInput('Call Ann tomorrow #work')).toMatchObject({ dueDate: '2026-12-22', category: 'praca' })
  })

  it('puts a task with only a time on today', () => {
    expect(parseQuickTodoInput('Dentysta 14:30').dueDate).toBe('2026-12-21')
  })

  it('leaves unknown words, impossible values and questions in the text', () => {
    expect(parseQuickTodoInput('Raport 2026-13-40 99:99 #sprint?').text).toBe('Raport 2026-13-40 99:99 #sprint?')
    expect(parseQuickTodoInput('jutro')).toMatchObject({ text: 'jutro', dueDate: null })
  })
})

describe('task text', () => {
  it('keeps the title on the first line and details below', () => {
    expect(splitTodoText(joinTodoText(' Zakupy\nduże ', 'mleko\nchleb'))).toEqual({
      title: 'Zakupy duże',
      details: 'mleko\nchleb',
    })
  })
})

describe('groupTodos', () => {
  it('groups by due date and orders upcoming by day', () => {
    const todo = (id: string, dueDate: string | null, extra: Partial<TodoItem> = {}): TodoItem => ({
      id, text: id, done: false, createdAt: '2026-12-01', dueDate, dueTime: null,
      priority: 'medium', category: 'inne', archivedAt: null, ...extra,
    })
    const groups = groupTodos([
      todo('late', '2026-12-28', { priority: 'high' }),
      todo('soon', '2026-12-23'),
      todo('old', '2026-12-20'),
      todo('now', '2026-12-21'),
      todo('any', null),
      todo('done', '2026-12-20', { done: true }),
      todo('archived', null, { archivedAt: '2026-12-01' }),
    ])
    const ids = Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.map((t) => t.id)]))
    expect(ids).toEqual({ overdue: ['old'], today: ['now'], upcoming: ['soon', 'late'], none: ['any'], done: ['done'] })
  })
})

describe('noteToTodoText', () => {
  const note = (extra: Partial<NoteDto>): NoteDto => ({
    id: '1', content: '', title: null, tags: [], archivedAt: null, ideaStatus: 'nowy',
    referenceUrl: null, referenceSource: null, ...extra,
  })

  it('uses the first line as the title and keeps tags', () => {
    expect(noteToTodoText(note({ content: '## Pomysł\n\nTreść', tags: ['app', 'x'] }), '-')).toBe('Pomysł\nTreść\n\n#app #x')
  })

  it('never loses a link address', () => {
    expect(noteToTodoText(note({ content: '[React](https://react.dev) docs' }), '-')).toBe(
      'React docs\n[React](https://react.dev) docs'
    )
    expect(noteToTodoText(note({ referenceUrl: 'https://a.pl' }), '-')).toContain('https://a.pl')
  })

  it('names an empty note', () => {
    expect(noteToTodoText(note({}), 'Notatka')).toBe('Notatka')
  })
})
