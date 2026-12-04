'use client'

/**
 * PublicWrappedClient — the entire /w/[slug] viewer surface.
 *
 * Drives five states off `usePublicWrapped(slug)`:
 *
 *   1. Loading — full-screen branded skeleton.
 *   2. 404 — ErrorState with copy.errors.notFound and a link back to /.
 *   3. Sealed (`data.isSealed`) — full-screen <Countdown unlockAt=… theme=… />.
 *   4. Password-locked (`data.requiresPassword`) — centered unlock form.
 *      On 401 we show "Wrong password." inline. After 5 failed attempts we
 *      surface copy.errors.rateLimited ("Slow down a little.") as a soft cap.
 *   5. Unlocked — a "Start" button overlaying a branded preview (cover image
 *      or theme gradient, the title in .text-display, the occasion name, and a
 *      "Made with Wrapped" footer). Clicking Start mounts <StoryViewer />.
 *
 * The wrapped's theme (parsed from JSON if string) is forwarded to the
 * StoryViewer and Countdown components as the `theme` prop.
 */

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, Lock, Play } from 'lucide-react'
import { usePublicWrapped, useUnlockPassword } from '@/hooks/use-wrapped'
import { ApiClientError } from '@/lib/api-client'
import { copy } from '@/lib/copy'
import { cn } from '@/lib/utils'
import { getTemplate, type OccasionTheme } from '@/templates'
import type { WrappedDTO, SlideDTO } from '@/lib/dto'
import type { Slide, SlideMedia } from '@/components/slides'
import type { SlideType } from '@/lib/validators/slides'
import { StoryViewer, soundscapeForOccasion } from '@/components/viewer/story-viewer'
import { Countdown } from '@/components/viewer/countdown'
import { UnwrappingOverlay } from '@/components/viewer/unwrapping-overlay'
import { ErrorState } from '@/components/common/states'
import { Logo } from '@/components/common/logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const MAX_PASSWORD_ATTEMPTS = 5

export function PublicWrappedClient({ slug }: { slug: string }) {
  const router = useRouter()
  const query = usePublicWrapped(slug)
  const [started, setStarted] = React.useState(false)
  const [unwrapping, setUnwrapping] = React.useState(false)

  const startWithUnwrapping = React.useCallback(() => {
    setUnwrapping(true)
  }, [])

  const onUnwrapDone = React.useCallback(() => {
    setUnwrapping(false)
    setStarted(true)
  }, [])

  // ─── Loading ──────────────────────────────────────────────────────────
  if (query.isLoading) {
    return <ViewerSkeleton />
  }

  // ─── 404 / other errors ───────────────────────────────────────────────
  if (query.isError) {
    const err = query.error
    const isNotFound = err instanceof ApiClientError && err.status === 404
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background px-6">
        <ErrorState
          title={isNotFound ? copy.errors.notFound : copy.errors.generic}
          subtitle={isNotFound ? 'This wrapped may have been deleted or never published.' : undefined}
          action={
            <Button asChild variant="outline">
              <Link href="/">Back home</Link>
            </Button>
          }
          className="mx-auto max-w-md"
        />
      </div>
    )
  }

  const data = query.data
  if (!data?.wrapped) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background px-6">
        <ErrorState
          title={copy.errors.generic}
          action={
            <Button asChild variant="outline">
              <Link href="/">Back home</Link>
            </Button>
          }
          className="mx-auto max-w-md"
        />
      </div>
    )
  }

  const wrapped = data.wrapped
  const theme = resolveTheme(wrapped)

  // ─── Sealed — countdown ───────────────────────────────────────────────
  if (data.isSealed && wrapped.unlockAt) {
    return (
      <Countdown unlockAt={new Date(wrapped.unlockAt)} theme={theme} />
    )
  }

  // ─── Password-locked ──────────────────────────────────────────────────
  if (data.requiresPassword) {
    return <PasswordGate slug={slug} />
  }

  // ─── Unlocked — preview + Start ───────────────────────────────────────
  const slides: Slide[] = (wrapped.slides ?? []).map(toViewerSlide)
  const occasionName = getTemplate(wrapped.templateId).name

  // If the user already clicked Start, mount the full-screen viewer.
  if (started && slides.length > 0) {
    return (
      <>
        <StoryViewer
          slides={slides}
          theme={theme}
          onClose={() => router.push('/')}
          slug={slug}
          soundscape={soundscapeForOccasion(wrapped.occasion)}
        />
        <UnwrappingOverlay active={unwrapping} theme={theme} onDone={onUnwrapDone} />
      </>
    )
  }

  return (
    <>
      <PreviewScreen
        wrapped={wrapped}
        theme={theme}
        occasionName={occasionName}
        onStart={startWithUnwrapping}
        hasSlides={slides.length > 0}
      />
      <UnwrappingOverlay active={unwrapping} theme={theme} onDone={onUnwrapDone} />
    </>
  )
}

// ─── Password gate ──────────────────────────────────────────────────────────

function PasswordGate({ slug }: { slug: string }) {
  const unlock = useUnlockPassword(slug)
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [attempts, setAttempts] = React.useState(0)
  const [slowDown, setSlowDown] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (slowDown) return
    setError(null)
    try {
      await unlock.mutateAsync(password)
      // Success — the parent query invalidates and refetches.
    } catch (err) {
      const next = attempts + 1
      setAttempts(next)
      if (next >= MAX_PASSWORD_ATTEMPTS) {
        setSlowDown(true)
        setError(copy.errors.rateLimited)
        return
      }
      if (err instanceof ApiClientError && err.status === 401) {
        setError('Wrong password.')
      } else {
        setError(err instanceof ApiClientError ? err.message : copy.errors.generic)
      }
    }
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-6 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <header className="flex flex-col items-center gap-3 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-gradient text-white">
            <Lock className="h-5 w-5" />
          </span>
          <h1 className="text-headline">This wrapped is locked.</h1>
          <p className="text-lead max-w-xs">
            Enter the password the creator shared with you.
          </p>
        </header>

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              autoFocus
              value={password}
              disabled={slowDown || unlock.isPending}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(error)}
            />
          </div>
          <Button
            type="submit"
            disabled={unlock.isPending || slowDown || password.length === 0}
            className="h-10"
          >
            {unlock.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Checking…</span>
              </>
            ) : (
              <span>Unlock</span>
            )}
          </Button>
        </form>

        <div className="mt-2 flex justify-center">
          <Link
            href="/"
            className="text-xs text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            Back to Wrapped
          </Link>
        </div>
      </div>
    </div>
  )
}

// ─── Preview screen (unlocked, before Start) ────────────────────────────────

function PreviewScreen({
  wrapped,
  theme,
  occasionName,
  onStart,
  hasSlides,
}: {
  wrapped: WrappedDTO
  theme: OccasionTheme
  occasionName: string
  onStart: () => void
  hasSlides: boolean
}) {
  return (
    <section
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-6 py-12 text-center"
      style={{ background: theme.gradient, color: theme.onGradientText ?? '#FFFFFF' }}
      aria-label={`Preview of ${wrapped.title}`}
    >
      {/* Cover media (if any) layered over the gradient */}
      {wrapped.coverMediaUrl ? (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${wrapped.coverMediaUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          aria-hidden
        />
      ) : null}
      {/* Subtle darkening for legibility */}
      <div
        className="absolute inset-0 bg-black/25"
        aria-hidden
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-6">
        <p
          className="text-xs uppercase tracking-[0.22em] font-medium"
          style={{ color: theme.accent }}
        >
          {occasionName}
        </p>
        <h1 className="text-display" style={{ color: theme.onGradientText ?? '#FFFFFF' }}>
          {wrapped.title}
        </h1>

        <Button
          type="button"
          onClick={onStart}
          disabled={!hasSlides}
          size="lg"
          className={cn(
            'mt-4 h-12 gap-2 rounded-full px-8 text-base font-medium',
            'bg-white text-black hover:bg-white/90',
          )}
        >
          <Play className="h-5 w-5" />
          {copy.viewer.start}
        </Button>

        {!hasSlides ? (
          <p
            className="text-sm"
            style={{ color: theme.onGradientText ? `${theme.onGradientText}CC` : 'rgba(255,255,255,0.85)' }}
          >
            {copy.errors.notReady}
          </p>
        ) : null}
      </div>

      {/* "Made with Wrapped" footer */}
      <footer
        className="absolute bottom-6 left-0 right-0 z-10 flex justify-center"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-black/30 px-3 py-1.5 text-xs text-white/90 backdrop-blur-sm transition hover:bg-black/45"
        >
          <Logo size={16} />
        </Link>
      </footer>
    </section>
  )
}

// ─── Loading skeleton ───────────────────────────────────────────────────────

function ViewerSkeleton() {
  return (
    <div
      className="flex min-h-[100dvh] w-full flex-col items-center justify-center gap-4 bg-background"
      role="status"
      aria-live="polite"
    >
      <Logo size={32} />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Loading…</span>
      </div>
    </div>
  )
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function resolveTheme(w: WrappedDTO): OccasionTheme {
  // `theme` is typed as `unknown` on the DTO; it is either an object already
  // (parsed on the server) or a JSON string. Normalize both forms.
  const raw = w.theme as OccasionTheme | string | null | undefined
  if (raw && typeof raw === 'object') return raw
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return parsed as OccasionTheme
    } catch {
      // fall through to template default
    }
  }
  return getTemplate(w.templateId).theme
}

function toViewerSlide(s: SlideDTO): Slide {
  return {
    id: s.id,
    wrappedId: s.wrappedId,
    order: s.order,
    type: s.type as SlideType,
    content: s.content,
    media: (s.media as SlideMedia[]) ?? [],
    musicUrl: s.musicUrl,
    animation: s.animation,
    durationMs: s.durationMs,
  }
}
