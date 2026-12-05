import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'
import { createSlideSchema } from '@/lib/validators/wrapped'
import { validateSlideContent } from '@/lib/validators/slides'
import { toSlideDTO, encodeJson } from '@/lib/dto'

/**
 * GET /api/wrapped/[id]/slides — list slides in order (owner only).
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')
    const { id } = await params
    const wrapped = await db.wrapped.findUnique({ where: { id } })
    if (!wrapped) return jsonError('NOT_FOUND', 'That wrapped does not exist.')
    if (wrapped.ownerId !== user.id) return jsonError('FORBIDDEN', 'Not yours.')
    const slides = await db.slide.findMany({
      where: { wrappedId: id },
      orderBy: { order: 'asc' },
    })
    return jsonOk({ slides: slides.map(toSlideDTO) })
  } catch (err) {
    return handleApiError(err)
  }
}

/**
 * POST /api/wrapped/[id]/slides — add a slide at the end of the order.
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
    const parsed = createSlideSchema.safeParse(body)
    if (!parsed.success) {
      return jsonError('UNPROCESSABLE', 'Check your details.', parsed.error.flatten().fieldErrors)
    }
    const { type, content, media, musicUrl, durationMs } = parsed.data
    const contentResult = validateSlideContent(type, content)
    if (!contentResult.success) {
      return jsonError('UNPROCESSABLE', 'Check slide content.', contentResult.error.fieldErrors)
    }

    const last = await db.slide.findFirst({
      where: { wrappedId: id },
      orderBy: { order: 'desc' },
      select: { order: true },
    })
    const nextOrder = (last?.order ?? -1) + 1

    const slide = await db.slide.create({
      data: {
        wrappedId: id,
        order: nextOrder,
        type,
        contentJson: encodeJson(contentResult.data),
        mediaJson: encodeJson(media),
        musicUrl: musicUrl || null,
        durationMs: durationMs ?? null,
      },
    })
    return jsonOk({ slide: toSlideDTO(slide) }, 201)
  } catch (err) {
    return handleApiError(err)
  }
}
