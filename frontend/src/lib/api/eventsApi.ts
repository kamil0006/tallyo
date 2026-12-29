import { api } from './client'
import { serializeUpdate } from './learningApi'
import type { EventCategory } from '../eventCategories'

export interface EventDto {
  id: string
  title: string
  date: string
  time?: string
  category?: string
  color?: string
  notes?: string
  recurrenceType?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'
  recurrenceInterval?: number
  recurrenceUnit?: 'day' | 'week' | 'month' | 'year'
  recurrenceUntil?: string
}

export const eventsApi = {
  getAll: () => api<EventDto[]>('/events'),
  create: (data: Omit<EventDto, 'id'>) => api<EventDto>('/events', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Omit<EventDto, 'id'>>) =>
    api<EventDto>(`/events/${id}`, { method: 'PATCH', body: serializeUpdate(data) }),
  delete: (id: string) => api(`/events/${id}`, { method: 'DELETE' }),
}

export const eventCategoriesApi = {
  /** null when the default categories were never changed. */
  get: () => api<EventCategory[] | null>('/event-categories'),
  save: (categories: EventCategory[]) =>
    api<EventCategory[]>('/event-categories', { method: 'PUT', body: JSON.stringify(categories) }),
}
