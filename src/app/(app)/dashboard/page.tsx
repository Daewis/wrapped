'use client'

/**
 * /dashboard — the user's list of wrappeds.
 *
 * Auth gate via useMe(): no user → redirect to /login.
 *
 * Renders a responsive grid of wrapped cards (1 / 2 / 3 cols). Each card shows
 * a 16:9 cover (or the wrapped's theme gradient), the title, a status badge
 * with a relative date, action buttons (Keep editing / View / Share), and a
 * delete button in the corner.
 *
 * Empty, loading, and error states are all designed per the spec.
 */

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { formatDistanceToNow, format } from 'date-fns'
import { Eye, Pencil, Share2, Trash2, Plus, Gift } from 'lucide-react'
import {
  useMe,
  useWrappedList,
  useDeleteWrapped,
} from '@/hooks/use-wrapped'
import { ApiClientError } from '@/lib/api-client'
import { copy } from '@/lib/copy'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { getTemplate, type OccasionTheme } from '@/templates'
import type { WrappedDTO } from '@/lib/dto'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/states'
import { InstallPrompt } from '@/components/pwa/install-prompt'

export default function DashboardPage() {
  const router = useRouter()
  const { toast } = useToast()
  const me = useMe()
  const list = useWrappedList()
  const deleteWrapped = useDeleteWrapped()

  // Auth gate.
  React.useEffect(() => {
    if (me.isLoading) return
    if (me.isError || !me.data?.user) {
      router.replace('/login')
    }
  }, [me.isLoading, me.isError, me.data, router])

  const handleDelete = async (w: WrappedDTO) => {
    const ok = window.confirm(`Delete “${w.title}”? This cannot be undone.`)
    if (!ok) return
    try {
      await deleteWrapped.mutateAsync(w.id)
      toast({ title: copy.toast.deleted })
    } catch (err) {
      toast({
        variant: 'destructive',
        title: copy.toast.error,
        description:
          err instanceof ApiClientError ? err.message : copy.errors.generic,
      })
    }
  }

  // Auth loading
  if (me.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingState label="Checking your session…" />
      </div>
    )
  }
  // Not signed in (redirect firing)
  if (!me.data?.user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingState label={copy.errors.unauthorized} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Dashboard
          </p>
          <h1 className="text-headline">{copy.dashboard.title}</h1>
          <p className="text-lead mt-1 max-w-md">{copy.dashboard.subtitle}</p>
        </div>
        <Button asChild size="lg" className="h-10">
          <Link href="/create">
            <Plus className="h-4 w-4" />
            {copy.dashboard.create}
          </Link>
        </Button>
      </header>

      {/* States */}
      {list.isLoading ? (
        <DashboardSkeleton />
      ) : list.isError ? (
        <ErrorState
          title={copy.errors.generic}
          subtitle="Could not load your wrappeds."
          action={
            <Button variant="outline" onClick={() => list.refetch()}>
              Try again
            </Button>
          }
          className="mx-auto max-w-md"
        />
      ) : !list.data?.wrappeds || list.data.wrappeds.length === 0 ? (
        <EmptyState
          icon={<Gift className="h-5 w-5" />}
          title={copy.dashboard.empty.title}
          subtitle={copy.dashboard.empty.subtitle}
          action={
            <Button asChild>
              <Link href="/create">{copy.dashboard.empty.cta}</Link>
            </Button>
          }
          className="mx-auto max-w-md"
        />
      ) : (
        <div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          role="list"
          aria-label="Your wrappeds"
        >
          {list.data.wrappeds.map((w) => (
            <WrappedCard key={w.id} wrapped={w} onDelete={() => handleDelete(w)} />
          ))}
        </div>
      )}

      {/* PWA install prompt — only renders when the browser has fired
          beforeinstallprompt (i.e. the app is installable and not yet
          installed). Mounted here so it doesn't nag landing-page visitors. */}
      <InstallPrompt />
    </div>
  )
}

// ─── Card ───────────────────────────────────────────────────────────────────

function WrappedCard({
  wrapped,
  onDelete,
}: {
  wrapped: WrappedDTO
  onDelete: () => void
}) {
  const theme = resolveTheme(wrapped)
  const statusBadge = renderStatusBadge(wrapped)
  const deleteMutation = useDeleteWrapped()
  const deleting = deleteMutation.isPending

  return (
    <article
      role="listitem"
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card/60 shadow-sm transition hover:border-border/80 hover:shadow-md"
    >
      {/* Cover */}
      <div className="relative aspect-[16/9] w-full overflow-hidden">
        {wrapped.coverMediaUrl ? (
          <img
            src={wrapped.coverMediaUrl}
            alt=""
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className="h-full w-full transition duration-500 group-hover:scale-[1.03]"
            style={{ background: theme.gradient }}
            aria-hidden
          />
        )}

        {/* Status badge overlay */}
        <div className="absolute left-3 top-3">{statusBadge}</div>

        {/* Delete button */}
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          aria-label="Delete wrapped"
          className={cn(
            'absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition',
            'hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            'disabled:opacity-60',
          )}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-title truncate">{wrapped.title}</h2>
          <p className="text-xs text-muted-foreground">
            {getTemplate(wrapped.templateId).name}
          </p>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
          <Button asChild size="sm" variant="default" className="h-8">
            <Link href={`/edit/${wrapped.id}`}>
              <Pencil className="h-3.5 w-3.5" />
              {copy.dashboard.card.continue}
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="h-8">
            <Link href={`/w/${wrapped.shareSlug}`}>
              <Eye className="h-3.5 w-3.5" />
              {copy.dashboard.card.view}
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="h-8"
            aria-label={copy.dashboard.card.share}
          >
            <Link href={`/w/${wrapped.shareSlug}`} target="_blank" rel="noreferrer">
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{copy.dashboard.card.share}</span>
            </Link>
          </Button>
        </div>
      </div>
    </article>
  )
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function resolveTheme(w: WrappedDTO): OccasionTheme {
  if (w.theme && typeof w.theme === 'object') {
    return w.theme as OccasionTheme
  }
  return getTemplate(w.templateId).theme
}

function renderStatusBadge(w: WrappedDTO) {
  // The copy templates use {date} as a placeholder.
  if (w.status === 'sealed' && w.unlockAt) {
    const date = formatDistanceToNow(new Date(w.unlockAt), { addSuffix: true })
    return (
      <Badge
        variant="secondary"
        className="bg-black/55 text-white backdrop-blur-sm"
      >
        {copy.dashboard.card.sealed.replace('{date}', date)}
      </Badge>
    )
  }
  if (w.status === 'unlocked') {
    const date = w.unlockedAt
      ? format(new Date(w.unlockedAt), 'd MMM yyyy')
      : format(new Date(w.updatedAt), 'd MMM yyyy')
    return (
      <Badge
        variant="secondary"
        className="bg-success/85 text-white backdrop-blur-sm"
      >
        {copy.dashboard.card.unlocked.replace('{date}', date)}
      </Badge>
    )
  }
  // draft
  const date = formatDistanceToNow(new Date(w.updatedAt), { addSuffix: true })
  return (
    <Badge variant="secondary" className="bg-black/45 text-white backdrop-blur-sm">
      {copy.dashboard.card.draft.replace('{date}', date)}
    </Badge>
  )
}

// ─── Skeleton ───────────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      aria-hidden
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card/40"
        >
          <Skeleton className="aspect-[16/9] w-full rounded-none" />
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
            <div className="mt-2 flex gap-2">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-16" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
