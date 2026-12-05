import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'
import {
  fetchTopTracks,
  refreshAccessToken,
  hasSpotify,
  type SpotifyTrack,
} from '@/lib/services/spotify'

/**
 * GET /api/spotify/top-tracks?limit=10
 *
 * Returns the user's top tracks from Spotify. Handles token refresh
 * automatically when the access token has expired.
 *
 * 503 if Spotify is not configured.
 * 401 if the user has not connected Spotify (no tokens on their account).
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')
    if (!hasSpotify()) {
      return jsonError(
        'SERVICE_UNAVAILABLE',
        'Spotify is not configured. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env.',
      )
    }

    const fullUser = await db.user.findUnique({ where: { id: user.id } })
    if (!fullUser?.spotifyAccessToken || !fullUser.spotifyRefreshToken) {
      return jsonError(
        'UNAUTHORIZED',
        'Connect your Spotify account first.',
      )
    }

    const limit = Math.min(
      20,
      Math.max(1, Number(req.nextUrl.searchParams.get('limit') ?? '10')),
    )

    // Refresh if the token is expired or about to expire (within 60s).
    let accessToken = fullUser.spotifyAccessToken
    const expiresAt = fullUser.spotifyExpiresAt?.getTime() ?? 0
    if (Date.now() + 60_000 > expiresAt) {
      const refreshed = await refreshAccessToken(fullUser.spotifyRefreshToken)
      if (!refreshed) {
        return jsonError(
          'UNAUTHORIZED',
          'Spotify session expired. Please reconnect your account.',
        )
      }
      await db.user.update({
        where: { id: user.id },
        data: {
          spotifyAccessToken: refreshed.accessToken,
          spotifyRefreshToken: refreshed.refreshToken,
          spotifyExpiresAt: new Date(refreshed.expiresAt),
        },
      })
      accessToken = refreshed.accessToken
    }

    const tracks: SpotifyTrack[] = await fetchTopTracks(accessToken, limit)
    return jsonOk({ tracks })
  } catch (err) {
    return handleApiError(err)
  }
}
