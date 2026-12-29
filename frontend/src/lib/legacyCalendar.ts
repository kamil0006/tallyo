import type { DemoEvent } from '../context/EventsContext'
import { eventCategoriesApi, eventsApi } from './api/eventsApi'
import { DEFAULT_EVENT_CATEGORIES, type EventCategory } from './eventCategories'

/**
 * Categories and repeats used to live only in the browser. They are moved to the account once per
 * browser, on the first visit; the originals stay under a "_migrated" key.
 */

type Recurrence = Pick<DemoEvent, 'recurrenceType' | 'recurrenceInterval' | 'recurrenceUnit' | 'recurrenceUntil'>

export type LegacyCalendar = {
  categories: EventCategory[] | null
  recurrence: Record<string, Recurrence>
}

export type LegacyPlan = {
  /** The list to save, or null when the saved one is already complete. */
  categories: EventCategory[] | null
  patches: { id: string; data: Partial<DemoEvent> }[]
}

const storageKeys = (userId: string) => [
  `tallyo_event_categories_v1_${userId}`,
  `tallyo_event_recurrence_v1_${userId}`,
]

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

export function readLegacyCalendar(userId: string): LegacyCalendar | null {
  const [categories, recurrence] = storageKeys(userId).map(readJson)
  if (!categories && !recurrence) return null
  return {
    categories: Array.isArray(categories) && categories.length > 0 ? (categories as EventCategory[]) : null,
    recurrence: (recurrence ?? {}) as Record<string, Recurrence>,
  }
}

function archiveLegacyCalendar(userId: string) {
  for (const key of storageKeys(userId)) {
    const value = localStorage.getItem(key)
    if (value !== null) localStorage.setItem(`${key}_migrated`, value)
    localStorage.removeItem(key)
  }
}

/** What was saved on the account first, e.g. from another device, wins over this browser. */
export function planLegacyMigration(
  legacy: LegacyCalendar,
  events: DemoEvent[],
  saved: EventCategory[] | null
): LegacyPlan {
  const renamedIds = new Map<string, string>()
  let categories: EventCategory[] | null = null

  if (legacy.categories && !saved) {
    categories = legacy.categories
  } else if (legacy.categories && saved) {
    const missing: EventCategory[] = []
    for (const category of legacy.categories) {
      // A missing default category was deleted on purpose.
      if (DEFAULT_EVENT_CATEGORIES.some((c) => c.id === category.id)) continue
      if (saved.some((c) => c.id === category.id)) continue
      const sameName = saved.find((c) => c.name.toLowerCase() === category.name.toLowerCase())
      if (sameName) renamedIds.set(category.id, sameName.id)
      else missing.push(category)
    }
    if (missing.length > 0) categories = [...saved, ...missing]
  }

  const patches: LegacyPlan['patches'] = []
  for (const event of events) {
    const data: Partial<DemoEvent> = {}
    const rule = legacy.recurrence[event.id]
    if (rule?.recurrenceType && rule.recurrenceType !== 'none' && !event.recurrenceType) {
      Object.assign(data, {
        recurrenceType: rule.recurrenceType,
        recurrenceInterval: rule.recurrenceInterval,
        recurrenceUnit: rule.recurrenceUnit,
        recurrenceUntil: rule.recurrenceUntil,
      })
    }
    const category = renamedIds.get(event.category ?? '')
    if (category) data.category = category
    if (Object.keys(data).length > 0) patches.push({ id: event.id, data })
  }
  return { categories, patches }
}

function applyPatches(events: DemoEvent[], patches: LegacyPlan['patches']): DemoEvent[] {
  const byId = new Map(patches.map((p) => [p.id, p.data]))
  return events.map((event) => ({ ...event, ...byId.get(event.id) }))
}

/** Returns the events with their repeats. When saving fails, the browser copy stays and the next visit tries again. */
export async function migrateLegacyCalendar(
  userId: string,
  legacy: LegacyCalendar,
  events: DemoEvent[]
): Promise<DemoEvent[]> {
  let plan = planLegacyMigration(legacy, events, null)
  try {
    plan = planLegacyMigration(legacy, events, await eventCategoriesApi.get())
    if (plan.categories) await eventCategoriesApi.save(plan.categories)
    for (const { id, data } of plan.patches) {
      const updated = await eventsApi.update(id, data)
      if (data.recurrenceType && updated.recurrenceType !== data.recurrenceType) {
        throw new Error('The server did not save the repeat')
      }
    }
    archiveLegacyCalendar(userId)
  } catch (err) {
    console.error('Moving calendar settings to the account failed:', err)
  }
  return applyPatches(events, plan.patches)
}
