import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { registerSchema } from '@/lib/validators/wrapped'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'
import { sendEmail } from '@/lib/services/email'

/**
 * POST /api/auth/register
 * Body: { name, email, password }
 *
 * Creates the user, then signs them in via NextAuth credentials. The client
 * follows up with a POST to /api/auth/callback/credentials.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    if (!body) return jsonError('BAD_REQUEST', 'Invalid JSON body.')
    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      return jsonError('UNPROCESSABLE', 'Check your details.', parsed.error.flatten().fieldErrors)
    }
    const { name, email, password } = parsed.data
    const lower = email.toLowerCase().trim()
    const existing = await db.user.findUnique({ where: { email: lower } })
    if (existing) {
      return jsonError('CONFLICT', 'That email is already registered. Try signing in.')
    }
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await db.user.create({
      data: { name, email: lower, passwordHash },
      select: { id: true, email: true, name: true },
    })
    // Fire-and-forget welcome email — Phase 3 will queue this through Agenda.
    void sendEmail({ kind: 'welcome', to: user.email, name: user.name ?? 'there' }).catch(() => {})
    return jsonOk({ user }, 201)
  } catch (err) {
    return handleApiError(err)
  }
}
