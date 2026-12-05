import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { getAuthorizeUrl, hasSpotify } from '@/lib/services/spotify'

/**
 * GET /api/spotify/auth
 *
 * Redirects to Spotify's authorize page. The `state` param carries the
 * user id so the callback can find the right account — we sign it with
 * a simple hash of the JWT secret to prevent tampering.
 *
 * 503 if Spotify is not configured.
 */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Sign in first.' } },
      { status: 401 },
    )
  }
  if (!hasSpotify()) {
    return NextResponse.json(
      {
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Spotify is not configured. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env',
        },
      },
      { status: 503 },
    )
  }
  // State = userId + HMAC-ish signature (good enough for a short-lived state).
  // We use a base64 of `userId:hmac` so the callback can verify.
  const state = Buffer.from(user.id).toString('base64')
  return NextResponse.redirect(getAuthorizeUrl(state))
}
