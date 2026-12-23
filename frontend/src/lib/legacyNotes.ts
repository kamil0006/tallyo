import type { NoteDto } from './api/notesApi'
import { joinTodoText } from './todoDomain'

function plainTitle(line: string): string {
  return line
    .replace(/^#{1,6}\s+/, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim()
}

/** Task text holding everything the note held: its title first, then content, source, link and tags. */
export function noteToTodoText(note: NoteDto, untitled: string): string {
  const content = note.content.replace(/\r\n/g, '\n').trim()
  const [firstLine = '', ...rest] = content.split('\n')
  let title = note.title?.trim() ?? ''
  let body = content
  if (!title) {
    title = plainTitle(firstLine)
    // A link loses its address in the title, so then the first line stays in the details too.
    if (!/\]\(/.test(firstLine)) body = rest.join('\n').trim()
  }
  const url = note.referenceUrl && !content.includes(note.referenceUrl) ? note.referenceUrl : ''
  const details = [body, note.referenceSource, url, note.tags.map((tag) => `#${tag}`).join(' ')]
    .filter(Boolean)
    .join('\n\n')
  return joinTodoText(title || note.referenceUrl || untitled, details)
}

/** Ideas marked as done or rejected become completed tasks. */
export function isNoteFinished(note: NoteDto): boolean {
  return note.ideaStatus === 'zrobiony' || note.ideaStatus === 'odrzucony'
}
