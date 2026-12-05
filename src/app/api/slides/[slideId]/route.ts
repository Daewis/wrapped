import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'
import { updateSlideSchema } from '@/lib/validators/wrapped'
import { validateSlideContent } from '@/lib/validators/slides'
import { toSlideDTO, encodeJson } from '@/lib/dto'

/**
 * PATCH /api/slides/[slideId] — update a slide's content/media/settings.
 * Re-validates content against the per-type schema on every write.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slideId: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')
    const { slideId } = await params
    const slide = await db.slide.findUnique({
      where: { id: slideId },
      include: { wrapped: { select: { ownerId: true } } },
    })
    if (!slide) return jsonError('NOT_FOUND', 'That slide does not exist.')
    if (slide.wrapped.ownerId !== user.id) return jsonError('FORBIDDEN', 'Not yours.')

    const body = await req.json().catch(() => null)
    if (!body) return jsonError('BAD_REQUEST', 'Invalid JSON body.')
    const parsed = updateSlideSchema.safeParse(body)
    if (!parsed.success) {
      return jsonError('UNPROCESSABLE', 'Check your details.', parsed.error.flatten().fieldErrors)
    }
    const input = parsed.data

    // If content is being updated, validate against the per-type schema.
    let contentJson: string | undefined
    if (input.content !== undefined) {
      const result = validateSlideContent(slide.type, input.content)
      if (!result.success) {
        return jsonError('UNPROCESSABLE', 'Check slide content.', result.error.fieldErrors)
      }
      contentJson = encodeJson(result.data)
    }

    const updated = await db.slide.update({
      where: { id: slideId },
      data: {
        ...(contentJson !== undefined ? { contentJson } : {}),
        ...(input.media !== undefined ? { mediaJson: encodeJson(input.media) } : {}),
        ...(input.musicUrl !== undefined ? { musicUrl: input.musicUrl || null } : {}),
        ...(input.durationMs !== undefined ? { durationMs: input.durationMs ?? null } : {}),
        ...(input.animation !== undefined ? { animation: input.animation } : {}),
      },
    })
    return jsonOk({ slide: toSlideDTO(updated) })
  } catch (err) {
    return handleApiError(err)
  }
}

/** DELETE /api/slides/[slideId] — removes the slide and renumbers the rest. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ slideId: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')
    const { slideId } = await params
    const slide = await db.slide.findUnique({
      where: { id: slideId },
      include: { wrapped: { select: { ownerId: true, id: true } } },
    })
    if (!slide) return jsonError('NOT_FOUND', 'That slide does not exist.')
    if (slide.wrapped.ownerId !== user.id) return jsonError('FORBIDDEN', 'Not yours.')

    // Delete then re-number the remaining siblings to keep `order` contiguous.
    await db.$transaction([
      db.slide.delete({ where: { id: slideId } }),
    ])
    const remaining = await db.slide.findMany({
      where: { wrappedId: slide.wrapped.id },
      orderBy: { order: 'asc' },
      select: { id: true },
    })
    await Promise.all(
      remaining.map((s, i) =>
        db.slide.update({ where: { id: s.id }, data: { order: i } }),
      ),
    )
    return jsonOk({ ok: true })
  } catch (err) {
    return handleApiError(err)
  }
}
