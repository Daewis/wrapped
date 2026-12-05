import { getCurrentUser } from '@/lib/session'
import { jsonOk } from '@/lib/api'

/** GET /api/me — current user, or 401. */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) return jsonOk({ user: null }, 200)
  return jsonOk({ user })
}
