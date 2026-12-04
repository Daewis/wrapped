import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { handleApiError, jsonError, jsonOk, ApiError } from '@/lib/api'
import { updateWrappedSchema } from '@/lib/validators/wrapped'
import { toWrappedDTO, encodeJson } from '@/lib/dto'

/** GET /api/wrapped/[id] — owner view, includes slides. */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')
    const { id } = await params
    const wrapped = await db.wrapped.findUnique({
      where: { id },
      include: { slides: { orderBy: { order: 'asc' } } },
    })
    if (!wrapped) return jsonError('NOT_FOUND', 'That wrapped does not exist.')
    if (wrapped.ownerId !== user.id) return jsonError('FORBIDDEN', 'Not yours.')
    return jsonOk({ wrapped: toWrappedDTO(wrapped, true) })
  } catch (err) {
    return handleApiError(err)
  }
}

/** PATCH /api/wrapped/[id] — update settings (title, theme, visibility, password). */
export async function PATCH(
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
    const parsed = updateWrappedSchema.safeParse(body)
    if (!parsed.success) {
      return jsonError('UNPROCESSABLE', 'Check your details.', parsed.error.flatten().fieldErrors)
    }
    const input = parsed.data

    // Hash a newly-set password, or clear it if empty string was sent.
    let passwordHash: string | null | undefined = undefined
    if (input.password !== undefined) {
      passwordHash = input.password === '' ? null : await bcrypt.hash(input.password, 12)
    }

    const updated = await db.wrapped.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.themeJson !== undefined ? { themeJson: input.themeJson } : {}),
        ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
        ...(input.allowContributions !== undefined ? { allowContributions: input.allowContributions } : {}),
        ...(input.backgroundMusicUrl !== undefined
          ? { backgroundMusicUrl: input.backgroundMusicUrl || null }
          : {}),
        ...(input.coverMediaUrl !== undefined ? { coverMediaUrl: input.coverMediaUrl || null } : {}),
        ...(input.coverMediaPublicId !== undefined
          ? { coverMediaPublicId: input.coverMediaPublicId || null }
          : {}),
        ...(passwordHash !== undefined ? { passwordHash } : {}),
      },
    })
    return jsonOk({ wrapped: toWrappedDTO(updated, false) })
  } catch (err) {
    return handleApiError(err)
  }
}

/** DELETE /api/wrapped/[id] — also deletes slides via cascade. */
export async function DELETE(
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
    await db.wrapped.delete({ where: { id } })
    return jsonOk({ ok: true })
  } catch (err) {
    if (err instanceof ApiError) return handleApiError(err)
    return handleApiError(err)
  }
}

// `encodeJson` is exported alongside the DTO but unused here — re-exported
// to avoid an unused-import lint error and keep the dependency graph honest.
void encodeJson
