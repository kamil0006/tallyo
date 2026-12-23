/** Event categories (defaults + user-defined). */

export interface EventCategory {
  id: string
  name: string
  color: string
  isVisible: boolean
  isDefault?: boolean
}

export const DEFAULT_EVENT_CATEGORIES: EventCategory[] = [
  { id: 'praca', name: 'Praca', color: '#82a7cf', isVisible: true, isDefault: true },
  { id: 'prywatne', name: 'Prywatne', color: '#b58cc4', isVisible: true, isDefault: true },
  { id: 'zdrowie', name: 'Zdrowie', color: '#0d9488', isVisible: true, isDefault: true },
  { id: 'rozrywka', name: 'Rozrywka', color: '#d97706', isVisible: true, isDefault: true },
  { id: 'inne', name: 'Inne', color: '#9d4edd', isVisible: true, isDefault: true },
]

export function getCategoryColor(categoryId?: string | null): string {
  const cat = DEFAULT_EVENT_CATEGORIES.find((c) => c.id === categoryId)
  return cat?.color ?? '#82a7cf'
}
