'use client'

import * as React from 'react'
import { Loader2, Music, Plus, Sparkles, X } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { ApiClientError } from '@/lib/api-client'
import { copy } from '@/lib/copy'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type SpotifyTrack = {
  title: string
  artist: string
  embedUrl: string
  spotifyUrl: string
  previewUrl: string | null
  albumArt: string | null
}

/**
 * SpotifyPicker — pulls the user's real top tracks from Spotify and lets
 * them pick which ones to add to the slide.
 *
 * Flow:
 *   1. If the user has not connected Spotify, show a "Connect Spotify"
 *      button that redirects to /api/spotify/auth.
 *   2. Once connected, fetch top tracks via /api/spotify/top-tracks.
 *   3. User selects which tracks to add → onAdd(tracks) callback.
 *
 * Gracefully degrades: if Spotify is not configured on the server, the
 * /top-tracks route returns 503 and we show a friendly message.
 */
export function SpotifyPicker({
  open,
  onClose,
  onAdd,
}: {
  open: boolean
  onClose: () => void
  onAdd: (tracks: SpotifyTrack[]) => void
}) {
  const { toast } = useToast()
  const [tracks, setTracks] = React.useState<SpotifyTrack[]>([])
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [loading, setLoading] = React.useState(false)
  const [needsConnect, setNeedsConnect] = React.useState(false)
  const [unavailable, setUnavailable] = React.useState(false)

  const fetchTracks = React.useCallback(async () => {
    setLoading(true)
    setNeedsConnect(false)
    setUnavailable(false)
    try {
      const res = await fetch('/api/spotify/top-tracks?limit=10', { credentials: 'same-origin' })
      if (res.status === 503) {
        setUnavailable(true)
        return
      }
      if (res.status === 401) {
        setNeedsConnect(true)
        return
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error?.message ?? 'Could not load tracks')
      }
      const data = (await res.json()) as { tracks: SpotifyTrack[] }
      setTracks(data.tracks)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: copy.toast.error,
        description: err instanceof Error ? err.message : copy.errors.generic,
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  React.useEffect(() => {
    if (open) {
      setSelected(new Set())
      void fetchTracks()
    }
  }, [open, fetchTracks])

  const toggle = (url: string) => {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(url)) next.delete(url)
      else next.add(url)
      return next
    })
  }

  const addSelected = () => {
    const picked = tracks.filter((t) => selected.has(t.spotifyUrl))
    onAdd(picked)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Music className="h-4 w-4 text-brand" />
            Your Spotify top tracks
          </DialogTitle>
          <DialogDescription>
            Pick from your most-played songs this year.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading your top tracks…
          </div>
        ) : unavailable ? (
          <div className="rounded-lg border border-border bg-surface/40 p-4 text-center text-sm text-muted-foreground">
            Spotify is not configured on this server.
            <br />
            You can still add songs manually.
          </div>
        ) : needsConnect ? (
          <div className="flex flex-col items-center gap-4 py-4">
            <p className="text-center text-sm text-muted-foreground">
              Connect your Spotify account to pull your real top tracks.
            </p>
            <Button asChild>
              <a href="/api/spotify/auth">Connect Spotify</a>
            </Button>
          </div>
        ) : tracks.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No tracks found. Listen to more music on Spotify and try again.
          </p>
        ) : (
          <>
            <ul className="max-h-[50vh] overflow-y-auto scroll-thin -mx-1 px-1">
              {tracks.map((t, i) => {
                const isSel = selected.has(t.spotifyUrl)
                return (
                  <li key={t.spotifyUrl}>
                    <button
                      type="button"
                      onClick={() => toggle(t.spotifyUrl)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl p-2 text-left transition',
                        isSel ? 'bg-brand/10 ring-1 ring-brand' : 'hover:bg-surface/60',
                      )}
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-brand">
                        {i + 1}
                      </span>
                      {t.albumArt ? (
                        <img
                          src={t.albumArt}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded object-cover"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{t.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{t.artist}</p>
                      </div>
                      {isSel ? (
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-white">
                          <Plus className="h-3 w-3 rotate-45" />
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {selected.size} selected
              </span>
              <Button onClick={addSelected} disabled={selected.size === 0}>
                <Sparkles className="h-4 w-4" />
                Add {selected.size > 0 ? selected.size : ''}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export type { SpotifyTrack }
