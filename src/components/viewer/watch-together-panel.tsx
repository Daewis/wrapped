'use client'

/**
 * WatchTogetherPanel — floating UI for the watch-together feature.
 *
 * Lives at the bottom-left of the StoryViewer, above the hint row. Three
 * visual states, all driven by the shared `useWatchTogether()` API:
 *
 *  1. NOT in a room      → a round "Watch together" button (Users icon).
 *                          Click opens a popover with Create / Join + code
 *                          input.
 *  2. IN a room as HOST  → the room code (big, click-to-copy), a "Copy invite
 *                          link" button, peer count, and Leave.
 *  3. IN a room as PEER  → "Connected to room CODE", peer count, and Leave.
 *
 * The host calls `wt.syncSlide(currentSlide)` whenever `currentSlide`
 * changes. Peers subscribe via `wt.onSlideAdvance()` and the viewer jumps to
 * that index through the `onSyncSlide` prop.
 *
 * The whole panel collapses to just the icon when `minimized` is true.
 */

import * as React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  Copy,
  Link2,
  Loader2,
  LogOut,
  Minus,
  Users,
} from 'lucide-react'
import { useWatchTogether } from '@/hooks/use-watch-together'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export interface WatchTogetherPanelProps {
  /** The wrapped's share slug — used to build the invite link. */
  slug: string
  /** Called when the host advances and we (a peer) should jump to that slide. */
  onSyncSlide: (index: number) => void
  /** The viewer's current slide index. The host broadcasts this to peers. */
  currentSlide: number
}

export function WatchTogetherPanel({
  slug,
  onSyncSlide,
  currentSlide,
}: WatchTogetherPanelProps): React.ReactElement {
  const wt = useWatchTogether()

  // ── Peer: react to slide:advance from the host ──────────────────────
  React.useEffect(() => {
    return wt.onSlideAdvance((index) => {
      onSyncSlide(index)
    })
  }, [wt, onSyncSlide])

  // ── Host: broadcast the current slide whenever it changes ───────────
  React.useEffect(() => {
    if (!wt.isHost || !wt.roomCode) return
    wt.syncSlide(currentSlide)
  }, [wt.isHost, wt.roomCode, wt, currentSlide])

  const [minimized, setMinimized] = React.useState(false)

  // ── Not in a room: just the launcher button + popover ───────────────
  if (!wt.roomCode) {
    return <Launcher slug={slug} />
  }

  // ── In a room: the floating status card ─────────────────────────────
  return (
    <div
      className="fixed left-4 z-30 flex flex-col gap-2"
      style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
      role="region"
      aria-label="Watch together"
    >
      <AnimatePresence initial={false} mode="wait">
        {minimized ? (
          <motion.div
            key="min"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.15 }}
          >
            <Button
              type="button"
              size="icon"
              variant="secondary"
              aria-label="Expand watch-together panel"
              onClick={() => setMinimized(false)}
              className={cn(
                'h-11 w-11 rounded-full bg-black/55 text-white backdrop-blur-md',
                'border border-white/15 hover:bg-black/70 hover:text-white',
              )}
            >
              <Users className="h-5 w-5" />
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className={cn(
              'w-64 rounded-2xl border border-white/15 bg-black/55 text-white',
              'p-3 shadow-2xl backdrop-blur-md',
            )}
          >
            {/* Header row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-white/70">
                <Users className="h-3.5 w-3.5" />
                <span>
                  {wt.isHost ? 'Hosting' : 'Watching'}
                  {' · '}
                  {wt.peerCount}
                </span>
              </div>
              <button
                type="button"
                aria-label="Minimize watch-together panel"
                onClick={() => setMinimized(true)}
                className="grid h-6 w-6 place-items-center rounded-md text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>

            {/* Connection dot */}
            <div className="mt-1 flex items-center gap-1.5 text-[11px]">
              <span
                className={cn(
                  'inline-block h-1.5 w-1.5 rounded-full',
                  wt.connected ? 'bg-emerald-400' : 'bg-amber-400',
                )}
                aria-hidden
              />
              <span className="text-white/60">
                {wt.connected ? 'Connected' : 'Reconnecting…'}
              </span>
            </div>

            {/* Room code (big, click-to-copy) */}
            <CopyableCode code={wt.roomCode} className="mt-2" />

            {/* Actions */}
            <div className="mt-2.5 flex flex-col gap-1.5">
              {wt.isHost ? <CopyInviteLink slug={slug} code={wt.roomCode} /> : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => wt.leaveRoom()}
                className={cn(
                  'h-8 w-full justify-start gap-2 rounded-md',
                  'text-white/80 hover:bg-white/10 hover:text-white',
                )}
              >
                <LogOut className="h-3.5 w-3.5" />
                Leave room
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Launcher (not-in-room state) ──────────────────────────────────────────

function Launcher({ slug: _slug }: { slug: string }): React.ReactElement {
  const wt = useWatchTogether()
  const [open, setOpen] = React.useState(false)
  const [joinCode, setJoinCode] = React.useState('')
  const [busy, setBusy] = React.useState<'create' | 'join' | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  const handleCreate = async (): Promise<void> => {
    setError(null)
    setBusy('create')
    try {
      await wt.createRoom()
      setOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room')
    } finally {
      setBusy(null)
    }
  }

  const handleJoin = async (): Promise<void> => {
    setError(null)
    const code = joinCode.trim().toUpperCase()
    if (code.length !== 6) {
      setError('Room codes are 6 characters.')
      return
    }
    setBusy('join')
    try {
      const ok = await wt.joinRoom(code)
      if (!ok) {
        setError('Room not found. Check the code and try again.')
        return
      }
      setOpen(false)
      setJoinCode('')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div
      className="fixed left-4 z-30"
      style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            size="icon"
            aria-label="Watch together"
            className={cn(
              'h-11 w-11 rounded-full bg-black/55 text-white backdrop-blur-md',
              'border border-white/15 hover:bg-black/70 hover:text-white',
            )}
          >
            <Users className="h-5 w-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={8}
          className={cn(
            'w-72 rounded-xl border-white/15 bg-zinc-900/95 p-3 text-white',
            'shadow-2xl backdrop-blur-md',
          )}
        >
          <div className="flex items-center gap-2 px-1 pb-2">
            <Users className="h-4 w-4 text-white/80" />
            <span className="text-sm font-medium">Watch together</span>
          </div>
          <p className="px-1 pb-3 text-xs leading-relaxed text-white/60">
            Create a room and share the code, or join an existing one. The
            host's slides stay in sync with everyone watching.
          </p>

          {/* Create */}
          <Button
            type="button"
            onClick={handleCreate}
            disabled={busy !== null}
            className="h-9 w-full justify-center gap-2 rounded-md bg-white text-black hover:bg-white/90"
          >
            {busy === 'create' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating…
              </>
            ) : (
              <>
                <Users className="h-4 w-4" />
                Create room
              </>
            )}
          </Button>

          {/* Divider */}
          <div className="my-3 flex items-center gap-2 text-[11px] text-white/40">
            <span className="h-px flex-1 bg-white/15" />
            <span>OR</span>
            <span className="h-px flex-1 bg-white/15" />
          </div>

          {/* Join */}
          <div className="flex flex-col gap-2">
            <Input
              value={joinCode}
              onChange={(e) =>
                setJoinCode(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z2-9]/g, '')
                    .slice(0, 6),
                )
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !busy) {
                  e.preventDefault()
                  void handleJoin()
                }
              }}
              placeholder="ENTER CODE"
              aria-label="Room code"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              inputMode="text"
              className={cn(
                'h-9 rounded-md border-white/20 bg-white/5 text-center',
                'font-mono text-sm uppercase tracking-[0.3em] text-white',
                'placeholder:text-white/30 placeholder:tracking-normal',
              )}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={handleJoin}
              disabled={busy !== null || joinCode.length !== 6}
              className="h-9 w-full justify-center gap-2 rounded-md bg-white/10 text-white hover:bg-white/20"
            >
              {busy === 'join' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Joining…
                </>
              ) : (
                'Join room'
              )}
            </Button>
          </div>

          {error ? (
            <p
              role="alert"
              className="mt-2 rounded-md bg-red-500/15 px-2 py-1.5 text-xs text-red-200"
            >
              {error}
            </p>
          ) : null}
        </PopoverContent>
      </Popover>
    </div>
  )
}

// ─── Copyable room code ────────────────────────────────────────────────────

function CopyableCode({
  code,
  className,
}: {
  code: string
  className?: string
}): React.ReactElement {
  const [copied, setCopied] = React.useState(false)

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard may be unavailable (permissions, non-secure context).
      // Silently ignore — the user can still read the code.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={`Room code ${code}, click to copy`}
      className={cn(
        'group flex w-full items-center justify-between gap-2 rounded-lg',
        'bg-white/10 px-3 py-2 text-left transition-colors hover:bg-white/15',
        className,
      )}
    >
      <span className="font-mono text-2xl font-semibold tracking-[0.18em] text-white">
        {code}
      </span>
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-white/60 transition-colors group-hover:text-white">
        {copied ? (
          <Check className="h-4 w-4 text-emerald-400" />
        ) : (
          <Copy className="h-4 w-4" />
        )}
      </span>
    </button>
  )
}

// ─── Copy invite link ──────────────────────────────────────────────────────

function CopyInviteLink({
  slug,
  code,
}: {
  slug: string
  code: string
}): React.ReactElement {
  const [copied, setCopied] = React.useState(false)

  const link = React.useMemo(() => {
    if (typeof window === 'undefined') return `?room=${code}`
    const origin = window.location.origin
    return `${origin}/w/${slug}?room=${code}`
  }, [slug, code])

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // ignore
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => void copy()}
      className={cn(
        'h-8 w-full justify-start gap-2 rounded-md',
        'text-white/80 hover:bg-white/10 hover:text-white',
      )}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-400" />
      ) : (
        <Link2 className="h-3.5 w-3.5" />
      )}
      {copied ? 'Link copied' : 'Copy invite link'}
    </Button>
  )
}
