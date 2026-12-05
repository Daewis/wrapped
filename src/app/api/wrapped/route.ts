import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'
import { createWrappedSchema } from '@/lib/validators/wrapped'
import { getTemplate } from '@/templates'
import { newShareSlug } from '@/lib/services/share'
import { toWrappedDTO } from '@/lib/dto'

/**
 * GET /api/wrapped — list the current user's wrappeds, newest first.
 */
export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')
    const wrappeds = await db.wrapped.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: 'desc' },
    })
    return jsonOk({ wrappeds: wrappeds.map((w) => toWrappedDTO(w, false)) })
  } catch (err) {
    return handleApiError(err)
  }
}

/**
 * POST /api/wrapped — create a new wrapped from a template.
 * Pre-populates the default slide sequence for the chosen occasion.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')
    const body = await req.json().catch(() => null)
    if (!body) return jsonError('BAD_REQUEST', 'Invalid JSON body.')
    const parsed = createWrappedSchema.safeParse(body)
    if (!parsed.success) {
      return jsonError('UNPROCESSABLE', 'Check your details.', parsed.error.flatten().fieldErrors)
    }
    const { title, occasion, templateId } = parsed.data
    const template = getTemplate(templateId)
    const shareSlug = newShareSlug()

    const wrapped = await db.wrapped.create({
      data: {
        ownerId: user.id,
        title,
        occasion,
        templateId: template.id,
        themeJson: JSON.stringify(template.theme),
        status: 'draft',
        visibility: 'link',
        shareSlug,
        slides: {
          create: template.defaultSlides.map((type, i) => ({
            order: i,
            type,
            contentJson: JSON.stringify(defaultContentFor(type)),
            mediaJson: '[]',
          })),
        },
      },
      include: { slides: { orderBy: { order: 'asc' } } },
    })
    return jsonOk({ wrapped: toWrappedDTO(wrapped, true) }, 201)
  } catch (err) {
    return handleApiError(err)
  }
}

// Local copy of defaultContent to avoid a circular import with the validator
// module (which has no DOM deps but pulls zod heavily). Inlined for clarity.
function defaultContentFor(type: string): unknown {
  switch (type) {
    case 'intro':
      return { title: 'Your year, wrapped', recipient: '', subtitle: '' }
    case 'photoCollage':
      return { captions: [], layout: 'grid' }
    case 'video':
      return { caption: '' }
    case 'voiceNote':
      return { caption: '', transcript: '' }
    case 'stats':
      return { stats: [{ label: 'Trips taken', value: '5' }] }
    case 'topSongs':
      return { songs: [{ title: '', artist: '', embedUrl: '' }] }
    case 'letter':
      return { body: '', signoff: 'Love,' }
    case 'quote':
      return { text: '', author: '' }
    case 'timeline':
      return { items: [{ date: '', title: '', note: '' }] }
    case 'outro':
      return { title: 'The end. Or the beginning.', message: '', cta: 'Make your own wrapped' }
    default:
      return {}
  }
}
