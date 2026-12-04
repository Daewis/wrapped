/**
 * Spotify service — OAuth authorization-code flow + Web API.
 *
 * Flow:
 *   1. User clicks "Connect Spotify" in the top-songs editor.
 *   2. We redirect to Spotify's authorize URL with scopes `user-top-read`.
 *   3. Spotify redirects back to /api/spotify/callback with a ?code.
 *   4. We exchange the code for access + refresh tokens.
 *   5. We store the tokens on the User record (spotifyAccessToken,
 *      spotifyRefreshToken, spotifyExpiresAt).
 *   6. The top-tracks route uses the access token to call
 *      https://api.spotify.com/v1/me/top/tracks.
 *
 * Graceful degradation: if SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET are not
 * set, the routes return 503 with a clear message. The rest of the app works
 * without Spotify — the top-songs editor still lets users type tracks manually.
 */

const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize'
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token'
const SPOTIFY_API = 'https://api.spotify.com/v1'

export function hasSpotify(): boolean {
  return Boolean(
    process.env.SPOTIFY_CLIENT_ID &&
      process.env.SPOTIFY_CLIENT_SECRET,
  )
}

export function spotifyRedirectUri(): string {
  const origin = process.env.NEXTAUTH_URL || 'http://localhost:3000'
  return `${origin.replace(/\/$/, '')}/api/spotify/callback`
}

export function getAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.SPOTIFY_CLIENT_ID!,
    response_type: 'code',
    redirect_uri: spotifyRedirectUri(),
    state,
    scope: 'user-top-read',
    show_dialog: 'true',
  })
  return `${SPOTIFY_AUTH_URL}?${params.toString()}`
}

export type SpotifyTokens = {
  accessToken: string
  refreshToken: string
  expiresAt: number // epoch ms
}

export async function exchangeCodeForTokens(code: string): Promise<SpotifyTokens> {
  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization:
        'Basic ' +
        Buffer.from(
          `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`,
        ).toString('base64'),
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: spotifyRedirectUri(),
    }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Spotify token exchange failed: ${res.status} ${text}`)
  }
  const data = (await res.json()) as {
    access_token: string
    refresh_token: string
    expires_in: number
  }
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  }
}

export async function refreshAccessToken(refreshToken: string): Promise<SpotifyTokens | null> {
  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization:
        'Basic ' +
        Buffer.from(
          `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`,
        ).toString('base64'),
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  })
  if (!res.ok) return null
  const data = (await res.json()) as {
    access_token: string
    refresh_token?: string
    expires_in: number
  }
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresAt: Date.now() + data.expires_in * 1000,
  }
}

export type SpotifyTrack = {
  title: string
  artist: string
  embedUrl: string
  spotifyUrl: string
  previewUrl: string | null
  albumArt: string | null
}

export async function fetchTopTracks(
  accessToken: string,
  limit = 10,
): Promise<SpotifyTrack[]> {
  const url = new URL(`${SPOTIFY_API}/me/top/tracks`)
  url.searchParams.set('limit', String(limit))
  url.searchParams.set('time_range', 'medium_term')
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    throw new Error(`Spotify API error: ${res.status}`)
  }
  const data = (await res.json()) as {
    items: Array<{
      name: string
      external_urls: { spotify: string }
      preview_url: string | null
      album?: { images?: Array<{ url: string }> }
      artists: Array<{ name: string }>
    }>
  }
  return data.items.map((t) => ({
    title: t.name,
    artist: t.artists.map((a) => a.name).join(', '),
    embedUrl: t.external_urls.spotify,
    spotifyUrl: t.external_urls.spotify,
    previewUrl: t.preview_url,
    albumArt: t.album?.images?.[0]?.url ?? null,
  }))
}
