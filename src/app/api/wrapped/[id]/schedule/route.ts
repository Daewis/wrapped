import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'

const bodySchema = z.object({
  scheduledSendAt: z.string().datetime().nullable(),
  scheduledSendTo: z.string().max(2000).optional(), // comma-separated emails
})

/**
 * POST /api/wrapped/[id]/schedule
 *
 * Set or clear the scheduled send time. The wrapped is fully viewable
 * immediately — this only controls when the "delivered" email goes out.
 *
 * Pass `scheduledSendAt: null` to cancel a schedule.
 */
export async function POST(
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
    const parsed = bodySchema.safeParse(body)
    if (!parsed.success) {
      return jsonError('UNPROCESSABLE', 'Check your details.', parsed.error.flatten().fieldErrors)
    }

    const sendAt = parsed.data.scheduledSendAt ? new Date(parsed.data.scheduledSendAt) : null
    // Don't allow scheduling in the past.
    if (sendAt && sendAt.getTime() < Date.now() - 60_000) {
      return jsonError('BAD_REQUEST', 'Pick a time in the future.')
    }

    const updated = await db.wrapped.update({
      where: { id },
      data: {
        scheduledSendAt: sendAt,
        scheduledSendTo: parsed.data.scheduledSendTo ?? null,
      },
    })
    return jsonOk({
      scheduledSendAt: updated.scheduledSendAt,
      scheduledSendTo: updated.scheduledSendTo,
    })
  } catch (err) {
    return handleApiError(err)
  }
}
