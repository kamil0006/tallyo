import { localISODate, parseLocalYMD, type TodoCategory, type TodoPriority } from './todoDomain'

export interface QuickParsedTodo {
  text: string
  dueDate: string | null
  dueTime: string | null
  priority: TodoPriority
  category: TodoCategory
}

const DAY_OFFSETS: Record<string, number> = {
  dziś: 0,
  dzis: 0,
  dzisiaj: 0,
  today: 0,
  jutro: 1,
  tomorrow: 1,
  pojutrze: 2,
}

const CATEGORY_TAGS: Record<string, TodoCategory> = {
  '#dom': 'dom',
  '#home': 'dom',
  '#praca': 'praca',
  '#work': 'praca',
  '#finanse': 'finanse',
  '#finance': 'finanse',
  '#nauka': 'nauka',
  '#learning': 'nauka',
  '#zdrowie': 'zdrowie',
  '#health': 'zdrowie',
  '#inne': 'inne',
  '#other': 'inne',
}

function parseDate(word: string): string | null {
  if (word in DAY_OFFSETS) {
    const d = new Date()
    return localISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + DAY_OFFSETS[word]))
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(word)) return null
  return localISODate(parseLocalYMD(word)) === word ? word : null
}

function parseTime(word: string): string | null {
  const match = word.match(/^(\d{1,2}):(\d{2})$/)
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return null
  return `${match[1].padStart(2, '0')}:${match[2]}`
}

/** Reads "Zapłacić rachunki jutro 14:30 #finanse !" word by word; what it does not know stays in the text. */
export function parseQuickTodoInput(raw: string): QuickParsedTodo {
  let category: TodoCategory | null = null
  let dueDate: string | null = null
  let dueTime: string | null = null
  let important = false
  const kept: string[] = []

  for (const token of raw.trim().split(/\s+/)) {
    const word = token.toLowerCase().replace(/[.,;!]+$/, '')
    const date: string | null = dueDate ? null : parseDate(word)
    const time: string | null = dueTime ? null : parseTime(word)
    const tag: TodoCategory | undefined = category ? undefined : CATEGORY_TAGS[word]
    if (!date && !time && !tag) {
      kept.push(token)
      continue
    }
    if (date) dueDate = date
    if (tag) category = tag
    if (time) {
      dueTime = time
      // "o 14:30" / "at 14:30" — the preposition goes with the time.
      if (/^(o|at)$/i.test(kept[kept.length - 1] ?? '')) kept.pop()
    }
    if (token.endsWith('!')) important = true
  }

  let text = kept.join(' ')
  if (/!$/.test(text)) {
    important = true
    text = text.replace(/\s*!+$/, '')
  }
  // Nothing but shortcuts: take it literally.
  if (!text) return { text: raw.trim(), dueDate: null, dueTime: null, priority: 'medium', category: 'inne' }

  return {
    text,
    // A time on its own means today.
    dueDate: dueDate ?? (dueTime ? localISODate() : null),
    dueTime,
    priority: important ? 'high' : 'medium',
    category: category ?? 'inne',
  }
}
