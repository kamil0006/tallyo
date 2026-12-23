import { Clock, Tag, BookOpen, FolderKanban, GraduationCap, RotateCcw, Zap } from 'lucide-react'
import type { TFunction } from 'i18next'
import type { Certification, LearningSession, SessionType } from '../../context/LearningContext'
import { activeDateLocale, parseLocalYmd, shiftYmd, todayYmd } from '../../lib/localDate'

export const SESSION_TYPE_OPTIONS: { value: SessionType; icon: typeof Clock }[] = [
  { value: 'kurs', icon: GraduationCap },
  { value: 'ksiazka', icon: BookOpen },
  { value: 'projekt', icon: FolderKanban },
  { value: 'praktyka', icon: Zap },
  { value: 'powtorka', icon: RotateCcw },
  { value: 'inne', icon: Tag },
]

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h} h ${m} min` : `${h} h`
}

/** Minutes studied on each day of the current week, Monday to Sunday. */
export function getWeekDays(
  sessions: Pick<LearningSession, 'date' | 'minutes'>[],
  today = todayYmd()
): { date: string; minutes: number }[] {
  const monday = shiftYmd(today, -((parseLocalYmd(today).getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const date = shiftYmd(monday, i)
    return {
      date,
      minutes: sessions.filter((s) => s.date === date).reduce((sum, s) => sum + s.minutes, 0),
    }
  })
}

/** Newest first; sessions from one day in the order they were added. */
export function sortSessions(sessions: LearningSession[]): LearningSession[] {
  return [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
}

/** "today", "yesterday" or a short date; the year only when it is not the current one. */
export function formatDay(date: string, t: TFunction<'learning'>, today = todayYmd()): string {
  if (date === today) return t('common.today')
  if (date === shiftYmd(today, -1)) return t('common.yesterday')
  return parseLocalYmd(date).toLocaleDateString(activeDateLocale(), {
    day: 'numeric',
    month: 'short',
    ...(date.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }),
  })
}

export const DEFAULT_BOOK_CATEGORIES = ['Programowanie', 'Biznes', 'Psychologia', 'Rozwój osobisty', 'Inne']

const BOOK_CATEGORY_LABEL_KEYS: Record<string, string> = {
  Programowanie: 'categoryProgramming',
  Biznes: 'categoryBusiness',
  Psychologia: 'categoryPsychology',
  'Rozwój osobisty': 'categoryPersonalGrowth',
  Inne: 'categoryOther',
}

export function bookCategoryLabel(category: string, t: TFunction<'learning'>): string {
  const key = BOOK_CATEGORY_LABEL_KEYS[category]
  return key ? t(`books.${key}`) : category
}

export type CertificateStatus = 'valid' | 'expiring' | 'expired'

/** A certificate is still valid on its expiry day. */
export function getCertificateStatus(
  cert: Pick<Certification, 'expiryDate' | 'renewalReminderDays'>,
  today = todayYmd()
): { status: CertificateStatus; daysLeft: number | null } {
  if (!cert.expiryDate) return { status: 'valid', daysLeft: null }
  const daysLeft = Math.round(
    (parseLocalYmd(cert.expiryDate).getTime() - parseLocalYmd(today).getTime()) / 86_400_000
  )
  if (daysLeft < 0) return { status: 'expired', daysLeft }
  return { status: daysLeft <= (cert.renewalReminderDays ?? 90) ? 'expiring' : 'valid', daysLeft }
}
