import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

/**
 * Resolve the current authenticated user from the NextAuth session.
 * Returns null for anonymous requests — callers decide how to handle that.
 */
export async function getCurrentUser() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  // Re-fetch from DB so we always have fresh fields (e.g. if email changes).
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, image: true },
  })
  return user
}
