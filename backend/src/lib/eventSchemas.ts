import { z } from 'zod'

export const recurrenceTypeSchema = z.enum(['daily', 'weekly', 'monthly', 'yearly', 'custom'])
export const recurrenceUnitSchema = z.enum(['day', 'week', 'month', 'year'])
export const recurrenceIntervalSchema = z.number().int().min(1).max(1000)

/** Categories are kept as one list per user; events point to them by id. */
export const eventCategoriesSchema = z
  .array(
    z.object({
      id: z.string().min(1).max(100),
      name: z.string().trim().min(1).max(100),
      color: z.string().min(1).max(20),
      isVisible: z.boolean(),
      isDefault: z.boolean().optional(),
    })
  )
  .max(100)

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const recurrenceInputShape = {
  recurrenceType: recurrenceTypeSchema.or(z.literal('none')).nullable().optional(),
  recurrenceInterval: recurrenceIntervalSchema.nullable().optional(),
  recurrenceUnit: recurrenceUnitSchema.nullable().optional(),
  recurrenceUntil: ymd.nullable().optional(),
}

type RecurrenceInput = z.infer<z.ZodObject<typeof recurrenceInputShape>>

/** The rule is saved as a whole: without a type nothing changes, and an event that does not repeat keeps no leftovers. */
export function recurrenceData(input: RecurrenceInput) {
  if (input.recurrenceType === undefined) return {}
  if (input.recurrenceType === null || input.recurrenceType === 'none') {
    return { recurrenceType: null, recurrenceInterval: null, recurrenceUnit: null, recurrenceUntil: null }
  }
  const custom = input.recurrenceType === 'custom'
  return {
    recurrenceType: input.recurrenceType,
    recurrenceInterval: custom ? (input.recurrenceInterval ?? 1) : null,
    recurrenceUnit: custom ? (input.recurrenceUnit ?? 'day') : null,
    recurrenceUntil: input.recurrenceUntil ? new Date(input.recurrenceUntil) : null,
  }
}
