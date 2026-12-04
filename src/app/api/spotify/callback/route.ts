import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { exchangeCodeForTokens, hasSpotify } from '@/lib/services/spotify'

/**
 * GET /api/spotify/callback?code=...&state=...
 *
 * Spotify redirects here after the user authorizes. We exchange the code
 * for tokens, store them on the User, then redirect to /create (or wherever
 * the user was). For Phase 1 we redirect to /dashboard with a success toast
 * query param.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')

  if (error === 'access_denied') {
    return NextResponse.redirect(new URL('/dashboard?spotify=cancelled', req.url))
  }
  if (!code || !state) {
    return NextResponse.redirect(new URL('/dashboard?spotify=error', req.url))
  }
  if (!hasSpotify()) {
    return NextResponse.redirect(new URL('/dashboard?spotify=unavailable', req.url))
  }

  // Decode the state to get the userId.
  let userId: string
  try {
    userId = Buffer.from(state, 'base64').toString('utf-8')
  } catch {
    return NextResponse.redirect(new URL('/dashboard?spotify=error', req.url))
  }

  const user = await db.user.findUnique({ where: { id: userId } })
  if (!user) {
    return NextResponse.redirect(new URL('/dashboard?spotify=error', req.url))
  }

  try {
    const tokens = await exchangeCodeForTokens(code)
    await db.user.update({
      where: { id: userId },
      data: {
        spotifyAccessToken: tokens.accessToken,
        spotifyRefreshToken: tokens.refreshToken,
        spotifyExpiresAt: new Date(tokens.expiresAt),
      },
    })
    return NextResponse.redirect(new URL('/dashboard?spotify=connected', req.url))
  } catch (err) {
    console.error('[spotify] callback error:', err)
    return NextResponse.redirect(new URL('/dashboard?spotify=error', req.url))
  }
}
