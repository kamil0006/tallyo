import { Router } from 'express'
import { eventCategoriesSchema } from '../lib/eventSchemas.js'
import { prisma } from '../lib/prisma.js'
import { getAuthUser } from '../middleware/auth.js'

export const eventCategoriesRouter = Router()

/** null means the user has never changed the default categories. */
eventCategoriesRouter.get('/', async (req, res) => {
  const { userId } = getAuthUser(req)
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { eventCategories: true } })
  res.json(user?.eventCategories ?? null)
})

eventCategoriesRouter.put('/', async (req, res) => {
  const { userId } = getAuthUser(req)
  const categories = eventCategoriesSchema.parse(req.body)
  await prisma.user.update({ where: { id: userId }, data: { eventCategories: categories } })
  res.json(categories)
})
