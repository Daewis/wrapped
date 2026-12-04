import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'
import { reorderSlidesSchema } from '@/lib/validators/wrapped'

/**
 * PUT /api/wrapped/[id]/slides/reorder
 * Body: { order: [slideId, slideId, ...] }
 *
 * Sets each slide's `order` to its index in the array. The array must
 * contain every current slide id — anything else is rejected so partial
 * state cannot sneak in.
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')
    const { id } = await params
    const wrapped = await db.wrapped.findUnique({ where: { id } })
    if (!wrapped) return jsonError('NOT_FOUND', 'That wrapped does not exist.')
    if (wrapped.ownerId !== user.id) return jsonError('FORBIDDEN', 'Not yours.')

    const body = await req.json().catch(() => null)
    if (!body) return jsonError('BAD_REQUEST', 'Invalid JSON body.')
    const parsed = reorderSlidesSchema.safeParse(body)
    if (!parsed.success) {
      return jsonError('UNPROCESSABLE', 'Check your details.', parsed.error.flatten().fieldErrors)
    }

    const current = await db.slide.findMany({
      where: { wrappedId: id },
      select: { id: true },
    })
    const currentIds = new Set(current.map((s) => s.id))
    const incoming = new Set(parsed.data.order)
    if (currentIds.size !== incoming.size || [...incoming].some((x) => !currentIds.has(x))) {
      return jsonError(
        'BAD_REQUEST',
        'Slide order must include every existing slide exactly once.',
      )
    }

    await db.$transaction(
      parsed.data.order.map((slideId, i) =>
        db.slide.update({ where: { id: slideId }, data: { order: i } }),
      ),
    )
    const slides = await db.slide.findMany({
      where: { wrappedId: id },
      orderBy: { order: 'asc' },
    })
    return jsonOk({ slides })
  } catch (err) {
    return handleApiError(err)
  }
}
