import { prisma } from './prisma.js'
import { HttpError } from './httpError.js'

async function assertOwned(
  userId: string,
  id: string | null | undefined,
  lookup: (entityId: string) => Promise<{ id: string } | null>,
  message: string
): Promise<void> {
  if (id == null || id.trim() === '') return
  const row = await lookup(id.trim())
  if (!row) throw new HttpError(400, message)
}

export async function assertCourseOwned(userId: string, courseId: string | null | undefined): Promise<void> {
  await assertOwned(userId, courseId, (id) => prisma.course.findFirst({ where: { id, userId }, select: { id: true } }), 'Nieprawidłowy kurs')
}

export async function assertProjectOwned(userId: string, projectId: string | null | undefined): Promise<void> {
  await assertOwned(userId, projectId, (id) => prisma.project.findFirst({ where: { id, userId }, select: { id: true } }), 'Nieprawidłowy projekt')
}

export async function assertBookOwned(userId: string, bookId: string | null | undefined): Promise<void> {
  await assertOwned(userId, bookId, (id) => prisma.book.findFirst({ where: { id, userId }, select: { id: true } }), 'Nieprawidłowa książka')
}

export async function assertLearningSessionLinksOwned(
  userId: string,
  links: { courseId?: string | null; projectId?: string | null; bookId?: string | null }
): Promise<void> {
  await assertCourseOwned(userId, links.courseId)
  await assertProjectOwned(userId, links.projectId)
  await assertBookOwned(userId, links.bookId)
}
