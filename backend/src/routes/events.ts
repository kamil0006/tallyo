import { Router } from 'express'
import { z } from 'zod'
import { recurrenceData, recurrenceInputShape } from '../lib/eventSchemas.js'
import { getAuthUser } from '../middleware/auth.js'
import { prisma } from '../lib/prisma.js'

const createSchema = z.object({
  title: z.string().min(1).max(300),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().max(10).optional(),
  category: z.string().max(100).optional(),
  color: z.string().max(20).optional(),
  notes: z.string().max(5000).optional(),
  ...recurrenceInputShape,
})

// null clears a field; leaving it out keeps it.
const updateSchema = createSchema.partial().extend({
  time: createSchema.shape.time.nullable(),
  category: createSchema.shape.category.nullable(),
  color: createSchema.shape.color.nullable(),
  notes: createSchema.shape.notes.nullable(),
})

export const eventsRouter = Router()

eventsRouter.get('/', async (req, res) => {
  const userId = getAuthUser(req).userId
  const events = await prisma.event.findMany({
    where: { userId },
    orderBy: { date: 'asc' },
  })
  res.json(events)
})

eventsRouter.post('/', async (req, res) => {
  const userId = getAuthUser(req).userId
  const data = createSchema.parse(req.body)
  const event = await prisma.event.create({
    data: {
      userId,
      title: data.title.trim(),
      date: new Date(data.date),
      time: data.time?.trim() ?? null,
      category: data.category?.trim() ?? null,
      color: data.color?.trim() ?? null,
      notes: data.notes?.trim() ?? null,
      ...recurrenceData(data),
    },
  })
  res.status(201).json(event)
})

eventsRouter.patch('/:id', async (req, res) => {
  const userId = getAuthUser(req).userId
  const { id } = req.params
  const data = updateSchema.parse(req.body)
  const existing = await prisma.event.findFirst({ where: { id, userId } })
  if (!existing) return res.status(404).json({ error: 'Nie znaleziono' })
  const updated = await prisma.event.update({
    where: { id },
    data: {
      ...(data.title != null && { title: data.title.trim() }),
      ...(data.date != null && { date: new Date(data.date) }),
      ...(data.time !== undefined && { time: data.time?.trim() ?? null }),
      ...(data.category !== undefined && { category: data.category?.trim() ?? null }),
      ...(data.color !== undefined && { color: data.color?.trim() ?? null }),
      ...(data.notes !== undefined && { notes: data.notes?.trim() ?? null }),
      ...recurrenceData(data),
    },
  })
  res.json(updated)
})

eventsRouter.delete('/:id', async (req, res) => {
  const userId = getAuthUser(req).userId
  const { id } = req.params
  await prisma.event.deleteMany({ where: { id, userId } })
  res.status(204).send()
})
