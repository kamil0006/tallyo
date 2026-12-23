import { api } from './client'

/** A note from the former Notes section. Kept on the server; the app only moves them to To-do. */
export type NoteDto = {
  id: string
  content: string
  title: string | null
  tags: string[]
  archivedAt: string | null
  ideaStatus: string
  referenceUrl: string | null
  referenceSource: string | null
}

export const notesApi = {
  getAll: () => api<NoteDto[]>('/notes'),
  archive: (id: string) =>
    api<NoteDto>(`/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ archivedAt: new Date().toISOString() }),
    }),
}
