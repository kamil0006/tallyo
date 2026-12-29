import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../lib/queryClient'
import { useAuth } from './AuthContext'
import { eventCategoriesApi, eventsApi } from '../lib/api/eventsApi'
import { migrateLegacyCalendar, readLegacyCalendar } from '../lib/legacyCalendar'
import { queryKeys } from '../lib/queryKeys'
import { useAuthenticatedQueryEnabled } from '../hooks/useAuthenticatedQueryEnabled'
import { shiftYmd, todayYmd } from '../lib/localDate'
import { DEFAULT_EVENT_CATEGORIES, getCategoryColor, type EventCategory } from '../lib/eventCategories'

export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'
export type RecurrenceUnit = 'day' | 'week' | 'month' | 'year'

export interface DemoEvent {
  id: string
  title: string
  date: string
  time?: string
  category?: string
  color?: string
  notes?: string
  recurrenceType?: RecurrenceType
  recurrenceInterval?: number
  recurrenceUnit?: RecurrenceUnit
  recurrenceUntil?: string
  sourceEventId?: string
}

/** Single date format for UI and comparisons (YYYY-MM-DD). */
function normalizeEventDate(raw: string): string {
  return raw.split('T')[0]
}

function normalizeEvent(e: {
  id: string
  title: string
  date: string
  time?: string | null
  category?: string | null
  color?: string | null
  notes?: string | null
  recurrenceType?: RecurrenceType | null
  recurrenceInterval?: number | null
  recurrenceUnit?: RecurrenceUnit | null
  recurrenceUntil?: string | null
}): DemoEvent {
  return {
    id: e.id,
    title: e.title,
    date: normalizeEventDate(e.date),
    time: e.time ?? undefined,
    category: e.category ?? undefined,
    color: e.color ?? undefined,
    notes: e.notes ?? undefined,
    recurrenceType: e.recurrenceType ?? undefined,
    recurrenceInterval: e.recurrenceInterval ?? undefined,
    recurrenceUnit: e.recurrenceUnit ?? undefined,
    recurrenceUntil: e.recurrenceUntil ? normalizeEventDate(e.recurrenceUntil) : undefined,
  }
}

/** Placed around today, so the demo calendar is never empty. */
function getDemoEvents(): DemoEvent[] {
  const day = (offset: number) => shiftYmd(todayYmd(), offset)
  const list: DemoEvent[] = [
    { id: '1', title: 'Spotkanie zespołu', date: day(-21), time: '09:00', category: 'praca', recurrenceType: 'weekly' },
    { id: '2', title: 'Kontrola samochodu', date: day(-12), time: '08:00', category: 'inne' },
    { id: '3', title: 'Kolacja z rodziną', date: day(-5), time: '18:00', category: 'prywatne' },
    { id: '4', title: 'Trening', date: day(0), time: '18:30', category: 'zdrowie' },
    { id: '5', title: 'Spotkanie z klientem', date: day(2), time: '10:00', category: 'praca' },
    { id: '6', title: 'Urodziny mamy', date: day(4), category: 'prywatne', recurrenceType: 'yearly' },
    { id: '7', title: 'Kino z przyjaciółmi', date: day(4), time: '19:00', category: 'rozrywka' },
    { id: '8', title: 'Wizyta u dentysty', date: day(9), time: '14:30', category: 'zdrowie' },
    { id: '9', title: 'Prezentacja projektu', date: day(15), time: '11:00', category: 'praca' },
    { id: '10', title: 'Wyjazd w góry', date: day(24), category: 'rozrywka' },
  ]
  return list.map((event) => ({ ...event, color: getCategoryColor(event.category) }))
}

const DEMO_CATEGORIES_KEY = 'tallyo_event_categories_v1_demo'

function loadDemoCategories(): EventCategory[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(DEMO_CATEGORIES_KEY) ?? 'null') as EventCategory[] | null
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_EVENT_CATEGORIES
  } catch {
    return DEFAULT_EVENT_CATEGORIES
  }
}

async function loadEvents(userId: string): Promise<DemoEvent[]> {
  const events = (await eventsApi.getAll()).map(normalizeEvent)
  const legacy = readLegacyCalendar(userId)
  if (!legacy) return events
  const migrated = await migrateLegacyCalendar(userId, legacy, events)
  void queryClient.invalidateQueries({ queryKey: queryKeys.eventCategories(userId) })
  return migrated
}

async function loadCategories(userId: string): Promise<EventCategory[]> {
  return (await eventCategoriesApi.get()) ?? readLegacyCalendar(userId)?.categories ?? DEFAULT_EVENT_CATEGORIES
}

export function useEvents() {
  const { isDemoMode, user } = useAuth()
  const userId = user?.id ?? ''
  const queryEnabled = useAuthenticatedQueryEnabled() && !!userId
  const key = queryKeys.events(userId)
  const categoriesKey = queryKeys.eventCategories(userId || 'demo')

  const { data: events = [], isPending } = useQuery({
    queryKey: key,
    queryFn: isDemoMode ? getDemoEvents : () => loadEvents(userId),
    enabled: isDemoMode || queryEnabled,
    staleTime: isDemoMode ? Infinity : undefined,
    gcTime: isDemoMode ? Infinity : undefined,
  })

  const loading = !isDemoMode && isPending

  const { data: savedCategories } = useQuery({
    queryKey: categoriesKey,
    queryFn: isDemoMode ? loadDemoCategories : () => loadCategories(userId),
    enabled: isDemoMode || queryEnabled,
    staleTime: isDemoMode ? Infinity : undefined,
    gcTime: isDemoMode ? Infinity : undefined,
  })

  const categories = savedCategories ?? DEFAULT_EVENT_CATEGORIES

  const mergeSorted = (list: DemoEvent[]) =>
    [...list].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title))

  const addEvent = async (e: Omit<DemoEvent, 'id'>) => {
    const payload = {
      ...e,
      date: normalizeEventDate(e.date),
      recurrenceUntil: e.recurrenceUntil ? normalizeEventDate(e.recurrenceUntil) : undefined,
    }
    if (isDemoMode) {
      queryClient.setQueryData<DemoEvent[]>(key, (old) =>
        mergeSorted([
          ...(old ?? []),
          { ...payload, id: `demo-${(old ?? []).length + 1}-${payload.date}-${payload.title.toLowerCase().replace(/\s+/g, '-')}` },
        ])
      )
      return
    }
    try {
      const created = await eventsApi.create(payload)
      const row = normalizeEvent(created)
      queryClient.setQueryData<DemoEvent[]>(key, (old) =>
        mergeSorted([...(old ?? []).filter((ev) => ev.id !== row.id), row])
      )
    } catch {
      await queryClient.invalidateQueries({ queryKey: key })
    }
  }

  const updateEvent = async (id: string, updates: Partial<Omit<DemoEvent, 'id'>>) => {
    const patch = {
      ...updates,
      ...(updates.date != null ? { date: normalizeEventDate(updates.date) } : {}),
      ...(updates.recurrenceUntil !== undefined
        ? { recurrenceUntil: updates.recurrenceUntil ? normalizeEventDate(updates.recurrenceUntil) : undefined }
        : {}),
    }
    if (isDemoMode) {
      queryClient.setQueryData<DemoEvent[]>(key, (old) =>
        mergeSorted((old ?? []).map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)))
      )
      return
    }
    try {
      const updated = await eventsApi.update(id, patch)
      const row = normalizeEvent(updated)
      queryClient.setQueryData<DemoEvent[]>(key, (old) =>
        mergeSorted((old ?? []).map((ev) => (ev.id === id ? row : ev)))
      )
    } catch {
      await queryClient.invalidateQueries({ queryKey: key })
    }
  }

  const deleteEvent = async (id: string) => {
    if (isDemoMode) {
      queryClient.setQueryData<DemoEvent[]>(key, (old) => (old ?? []).filter((ev) => ev.id !== id))
      return
    }
    try {
      await eventsApi.delete(id)
      queryClient.setQueryData<DemoEvent[]>(key, (old) => (old ?? []).filter((ev) => ev.id !== id))
    } catch {
      await queryClient.invalidateQueries({ queryKey: key })
    }
  }

  const saveCategories = async (nextCategories: EventCategory[]) => {
    // Until the saved list arrives only the default one is known, and saving it would erase the rest.
    if (!savedCategories) return
    await queryClient.cancelQueries({ queryKey: categoriesKey })
    queryClient.setQueryData<EventCategory[]>(categoriesKey, nextCategories)
    if (isDemoMode) {
      localStorage.setItem(DEMO_CATEGORIES_KEY, JSON.stringify(nextCategories))
      return
    }
    try {
      await eventCategoriesApi.save(nextCategories)
    } catch {
      await queryClient.invalidateQueries({ queryKey: categoriesKey })
    }
  }

  const addCategory = (name: string, color: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const duplicate = categories.some((category) => category.name.toLowerCase() === trimmed.toLowerCase())
    if (duplicate) return

    const id = `cat-${Date.now()}-${trimmed.toLowerCase().replace(/\s+/g, '-')}`
    void saveCategories([...categories, { id, name: trimmed, color, isVisible: true }])
  }

  const updateCategory = (id: string, updates: Partial<Pick<EventCategory, 'name' | 'color'>>) => {
    const nextCategories = categories.map((category) =>
      category.id === id
        ? {
            ...category,
            ...(updates.name ? { name: updates.name.trim() || category.name } : {}),
            ...(updates.color ? { color: updates.color } : {}),
          }
        : category
    )
    void saveCategories(nextCategories)
  }

  const deleteCategory = (id: string) => {
    const nextCategories = categories.filter((category) => category.id !== id)
    void saveCategories(nextCategories)
    queryClient.setQueryData<DemoEvent[]>(key, (old) =>
      (old ?? []).map((event) => (event.category === id ? { ...event, category: undefined, color: undefined } : event))
    )
  }

  const toggleCategoryVisibility = (id: string) => {
    const nextCategories = categories.map((category) =>
      category.id === id ? { ...category, isVisible: !category.isVisible } : category
    )
    void saveCategories(nextCategories)
  }

  return {
    events,
    categories,
    addEvent,
    updateEvent,
    deleteEvent,
    addCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryVisibility,
    loading,
  }
}
