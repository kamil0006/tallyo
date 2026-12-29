import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { eventCategoriesApi, eventsApi } from './api/eventsApi'
import { DEFAULT_EVENT_CATEGORIES } from './eventCategories'
import { migrateLegacyCalendar, planLegacyMigration, readLegacyCalendar } from './legacyCalendar'

const own = (id: string, name: string) => ({ id, name, color: '#fff', isVisible: true })
const event = (id: string, over = {}) => ({ id, title: id, date: '2026-12-01', ...over })
const weekly = { recurrenceType: 'weekly' as const }

describe('planLegacyMigration', () => {
  it('moves everything when the account has nothing yet', () => {
    const categories = [...DEFAULT_EVENT_CATEGORIES, own('cat-1', 'Szkoła')]
    const plan = planLegacyMigration({ categories, recurrence: { a: weekly, gone: weekly } }, [event('a'), event('b')], null)
    expect(plan.categories).toEqual(categories)
    expect(plan.patches).toEqual([{ id: 'a', data: weekly }])
  })

  it('adds only what is missing when another device was first', () => {
    const saved = [own('cat-1', 'Szkoła')]
    const plan = planLegacyMigration(
      {
        categories: [...DEFAULT_EVENT_CATEGORIES, own('cat-2', 'szkoła'), own('cat-3', 'Sport')],
        recurrence: { a: weekly },
      },
      [event('a', { recurrenceType: 'daily' }), event('b', { category: 'cat-2' })],
      saved
    )
    expect(plan.categories).toEqual([...saved, own('cat-3', 'Sport')])
    expect(plan.patches).toEqual([{ id: 'b', data: { category: 'cat-1' } }])
  })
})

describe('migrateLegacyCalendar', () => {
  const key = 'tallyo_event_recurrence_v1_u1'
  beforeEach(() => localStorage.setItem(key, JSON.stringify({ a: weekly })))
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('runs once and keeps a copy', async () => {
    vi.spyOn(eventCategoriesApi, 'get').mockResolvedValue(null)
    vi.spyOn(eventsApi, 'update').mockResolvedValue({ ...event('a'), ...weekly })
    const events = await migrateLegacyCalendar('u1', readLegacyCalendar('u1')!, [event('a')])
    expect(events[0].recurrenceType).toBe('weekly')
    expect(readLegacyCalendar('u1')).toBeNull()
    expect(localStorage.getItem(`${key}_migrated`)).toContain('weekly')
  })

  it('loses nothing when the server fails or ignores the repeat', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(eventCategoriesApi, 'get').mockResolvedValue(null)
    vi.spyOn(eventsApi, 'update').mockRejectedValueOnce(new Error('502')).mockResolvedValueOnce(event('a'))
    for (let i = 0; i < 2; i++) {
      const events = await migrateLegacyCalendar('u1', readLegacyCalendar('u1')!, [event('a')])
      expect(events[0].recurrenceType).toBe('weekly')
      expect(readLegacyCalendar('u1')).not.toBeNull()
    }
  })
})
