import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'
import { z } from 'zod'

const bodySchema = z.object({ password: z.string().min(1).max(128) })

/**
 * POST /api/public/[slug]/unlock-password
 *
 * Checks the wrapped's password. On success, sets an httpOnly cookie that
 * the GET route uses to gate the full slide payload.
 *
 * Rate-limit note: Phase 2 will add a per-IP limiter here. For Phase 1 we
 * rely on bcrypt's slow compare as a soft brake.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params
    const wrapped = await db.wrapped.findUnique({ where: { shareSlug: slug } })
    if (!wrapped) return jsonError('NOT_FOUND', 'That wrapped does not exist.')
    if (!wrapped.passwordHash) {
      return jsonError('BAD_REQUEST', 'That wrapped is not password-protected.')
    }

    const body = await req.json().catch(() => null)
    if (!body) return jsonError('BAD_REQUEST', 'Invalid JSON body.')
    const parsed = bodySchema.safeParse(body)
    if (!parsed.success) {
      return jsonError('UNPROCESSABLE', 'Check your details.', parsed.error.flatten().fieldErrors)
    }

    const ok = await bcrypt.compare(parsed.data.password, wrapped.passwordHash)
    if (!ok) {
      return jsonError('UNAUTHORIZED', 'Wrong password. Try again?')
    }

    // Build a verifiable token: signed-by-bcrypt hash of wrappedId:passwordHash.
    // bcrypt's compare validates it on the next GET.
    const token = await bcrypt.hash(wrapped.id + ':' + wrapped.passwordHash, 10)
    const res = jsonOk({ ok: true })
    res.cookies.set(`wrapped-view-${wrapped.id}`, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      secure: process.env.NODE_ENV === 'production',
    })
    return res
  } catch (err) {
    return handleApiError(err)
  }
}
