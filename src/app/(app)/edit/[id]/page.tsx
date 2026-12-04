'use client'

/**
 * /edit/[id] — the editor page.
 *
 * Two-column layout: slide list (left, 320px) + slide editor (right).
 * Mobile collapses to a single column with the slide list in a side drawer.
 *
 * Autosave flow:
 *  - The SlideEditor emits onChange({ content?, media?, musicUrl?, durationMs? })
 *    on every field edit.
 *  - handleChange merges the partial into a per-slide draft (draftsRef) and
 *    sets saveStatus to 'saving'.
 *  - A per-slide 800ms debounce timer is (re)scheduled.
 *  - When the timer fires, flushSave sends the accumulated draft via
 *    useUpdateSlide.mutateAsync. On success: saveStatus → 'saved' (reverts to
 *    'idle' after 2s of no new changes). On error: saveStatus → 'error' + toast.
 *  - The SlideEditor reads `saving` and renders the dot/label.
 *
 *  Auth: useMe() gates the page. No user → redirect to /login.
 *  Owner check: useWrapped() 403/404 → error state.
 */

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, Menu, Plus, Share2, X } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import {
  useMe,
  useWrapped,
  useSlides,
  useCreateSlide,
  useUpdateSlide,
  useDeleteSlide,
  useReorderSlides,
  useUpdateWrapped,
} from '@/hooks/use-wrapped'
import { ApiClientError } from '@/lib/api-client'
import { copy } from '@/lib/copy'
import { cn } from '@/lib/utils'
import { defaultContent, type SlideType } from '@/lib/validators/slides'
import { getTemplate, templateList, type OccasionTheme } from '@/templates'
import type { SlideDTO, WrappedDTO } from '@/lib/dto'
import type { Slide, SlideMedia } from '@/components/slides'
import { SlideList } from '@/components/editor/slide-list'
import { SlideEditor, type SlideEditorChange } from '@/components/editor/slide-editor'
import { ThemePicker } from '@/components/editor/theme-picker'
import { StoryViewer } from '@/components/viewer/story-viewer'
import { ShareSheet } from '@/components/common/share-sheet'
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/states'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

const AUTOSAVE_DEBOUNCE_MS = 800
const SAVED_REVERT_MS = 2000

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

function resolveTheme(w: WrappedDTO): OccasionTheme {
  if (w.theme && typeof w.theme === 'object') {
    return w.theme as OccasionTheme
  }
  return getTemplate(w.templateId).theme
}

/**
 * Derive the currently-active theme id by matching the wrapped's stored theme
 * against the template gradients. Falls back to `wrapped.templateId` when no
 * match (e.g. a custom theme or legacy data).
 */
function resolveThemeId(w: WrappedDTO): string {
  const theme = w.theme as OccasionTheme | null
  if (theme && typeof theme.gradient === 'string') {
    const match = templateList.find((t) => t.theme.gradient === theme.gradient)
    if (match) return match.id
  }
  return w.templateId
}

export default function EditWrappedPage() {
  const params = useParams<{ id: string }>()
  const wrappedId = params.id
  const router = useRouter()
  const { toast } = useToast()

  // ─── Auth gate ────────────────────────────────────────────────────────
  const me = useMe()
  React.useEffect(() => {
    if (me.isLoading) return
    if (me.isError || !me.data?.user) {
      router.replace('/login')
    }
  }, [me.isLoading, me.isError, me.data, router])

  // ─── Data ─────────────────────────────────────────────────────────────
  const wrappedQuery = useWrapped(wrappedId)
  const slidesQuery = useSlides(wrappedId)

  const updateSlide = useUpdateSlide(wrappedId)
  const createSlide = useCreateSlide(wrappedId)
  const deleteSlide = useDeleteSlide(wrappedId)
  const reorderSlides = useReorderSlides(wrappedId)
  const updateWrapped = useUpdateWrapped(wrappedId)

  // ─── Local UI state ───────────────────────────────────────────────────
  const [selectedSlideId, setSelectedSlideId] = React.useState<string | null>(null)
  const [saveStatus, setSaveStatus] = React.useState<SaveStatus>('idle')
  const [previewOpen, setPreviewOpen] = React.useState(false)
  const [shareOpen, setShareOpen] = React.useState(false)
  const [mobileListOpen, setMobileListOpen] = React.useState(false)

  // ─── Autosave refs ────────────────────────────────────────────────────
  const draftsRef = React.useRef<Map<string, SlideEditorChange>>(new Map())
  const timersRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
  const savedRevertRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const selectedIdRef = React.useRef<string | null>(selectedSlideId)
  React.useEffect(() => {
    selectedIdRef.current = selectedSlideId
  }, [selectedSlideId])

  const slides: SlideDTO[] = slidesQuery.data?.slides ?? []
  const wrapped: WrappedDTO | undefined = wrappedQuery.data?.wrapped

  // Default to the first slide when the list loads.
  React.useEffect(() => {
    if (!selectedSlideId && slides.length > 0) {
      setSelectedSlideId(slides[0].id)
    }
    // If the selected slide was deleted, fall back to the first.
    if (selectedSlideId && slides.length > 0 && !slides.find((s) => s.id === selectedSlideId)) {
      setSelectedSlideId(slides[0].id)
    }
  }, [slides, selectedSlideId])

  const selectedSlide = React.useMemo(
    () => slides.find((s) => s.id === selectedSlideId) ?? null,
    [slides, selectedSlideId],
  )

  // ─── Autosave handlers ────────────────────────────────────────────────
  const flushSave = React.useCallback(
    async (slideId: string) => {
      const draft = draftsRef.current.get(slideId)
      if (!draft) return
      draftsRef.current.delete(slideId)
      try {
        await updateSlide.mutateAsync({ slideId, input: draft })
        if (selectedIdRef.current === slideId) {
          setSaveStatus('saved')
          if (savedRevertRef.current) clearTimeout(savedRevertRef.current)
          savedRevertRef.current = setTimeout(() => {
            if (selectedIdRef.current === slideId) setSaveStatus('idle')
          }, SAVED_REVERT_MS)
        }
      } catch (err) {
        if (selectedIdRef.current === slideId) setSaveStatus('error')
        toast({
          variant: 'destructive',
          title: copy.toast.error,
          description:
            err instanceof ApiClientError ? err.message : copy.errors.generic,
        })
      }
    },
    [updateSlide, toast],
  )

  const handleChange = React.useCallback(
    (slideId: string, input: SlideEditorChange) => {
      const prev = draftsRef.current.get(slideId) ?? {}
      const merged: SlideEditorChange = { ...prev, ...input }
      draftsRef.current.set(slideId, merged)

      if (selectedIdRef.current === slideId) {
        setSaveStatus('saving')
        if (savedRevertRef.current) {
          clearTimeout(savedRevertRef.current)
          savedRevertRef.current = null
        }
      }

      // (Re)schedule the debounce.
      const existing = timersRef.current.get(slideId)
      if (existing) clearTimeout(existing)
      const timer = setTimeout(() => {
        timersRef.current.delete(slideId)
        void flushSave(slideId)
      }, AUTOSAVE_DEBOUNCE_MS)
      timersRef.current.set(slideId, timer)
    },
    [flushSave],
  )

  // Flush pending drafts + clear timers on unmount.
  React.useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t))
      timersRef.current.clear()
      if (savedRevertRef.current) clearTimeout(savedRevertRef.current)
    }
  }, [])

  // ─── Slide CRUD handlers ──────────────────────────────────────────────
  const handleSelect = (id: string) => {
    setSelectedSlideId(id)
    setSaveStatus('idle')
    if (savedRevertRef.current) {
      clearTimeout(savedRevertRef.current)
      savedRevertRef.current = null
    }
    setMobileListOpen(false)
  }

  const handleReorder = async (newOrder: string[]) => {
    try {
      await reorderSlides.mutateAsync(newOrder)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: copy.toast.error,
        description:
          err instanceof ApiClientError ? err.message : copy.errors.generic,
      })
    }
  }

  const handleAddSlide = async (type: SlideType) => {
    try {
      const res = await createSlide.mutateAsync({
        type,
        content: defaultContent(type) as Record<string, unknown>,
        media: [],
      })
      setSelectedSlideId(res.slide.id)
      setMobileListOpen(false)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: copy.toast.error,
        description:
          err instanceof ApiClientError ? err.message : copy.errors.generic,
      })
    }
  }

  const handleThemeSelect = async (themeId: string) => {
    // Persist the picked theme via themeJson. The wrapped's templateId field
    // is not updatable through the current schema, so we store the theme
    // object only — the viewer reads `theme` for rendering.
    try {
      await updateWrapped.mutateAsync({
        themeJson: JSON.stringify(getTemplate(themeId).theme),
      })
    } catch (err) {
      toast({
        variant: 'destructive',
        title: copy.toast.error,
        description:
          err instanceof ApiClientError ? err.message : copy.errors.generic,
      })
    }
  }

  const handleDeleteSlide = async (id: string) => {
    // Optimistically pick the next slide before the refetch reshuffles.
    const idx = slides.findIndex((s) => s.id === id)
    const next = slides[idx + 1] ?? slides[idx - 1] ?? null
    if (selectedSlideId === id) {
      setSelectedSlideId(next?.id ?? null)
    }
    try {
      await deleteSlide.mutateAsync(id)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: copy.toast.error,
        description:
          err instanceof ApiClientError ? err.message : copy.errors.generic,
      })
    }
  }

  // ─── Render gates ─────────────────────────────────────────────────────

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

  // Wrapped loading
  if (wrappedQuery.isLoading) {
    return <EditorSkeleton />
  }

  // Wrapped error (403/404/other)
  if (wrappedQuery.isError || !wrapped) {
    const err = wrappedQuery.error
    const isForbidden =
      err instanceof ApiClientError && (err.status === 403 || err.status === 404)
    return (
      <ErrorState
        title={isForbidden ? copy.errors.notFound : copy.errors.generic}
        subtitle={
          isForbidden
            ? 'That wrapped does not exist, or you do not have access to it.'
            : undefined
        }
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        }
        className="mx-auto max-w-md"
      />
    )
  }

  const theme = resolveTheme(wrapped)
  const currentThemeId = resolveThemeId(wrapped)
  const viewerSlides = slides.map(toViewerSlide)

  return (
    <div className="flex flex-col gap-4">
      {/* Page toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {copy.editor.title}
          </p>
          <h1 className="text-headline truncate">{wrapped.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          {/* Mobile: open slide list drawer */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileListOpen(true)}
            aria-label="Open slide list"
          >
            <Menu className="h-4 w-4" />
            <span>Slides</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
            disabled={slides.length === 0}
          >
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline">{copy.editor.preview}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShareOpen(true)}
          >
            <Share2 className="h-4 w-4" />
            <span className="hidden sm:inline">{copy.editor.share}</span>
          </Button>
        </div>
      </div>

      {/* Two-column body */}
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Left pane — desktop */}
        <aside className="hidden flex-col gap-4 lg:flex" aria-label="Slides">
          <div className="rounded-2xl border border-border bg-card/40 p-3">
            <p className="mb-2 px-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Theme
            </p>
            <ThemePicker
              currentThemeId={currentThemeId}
              onSelect={handleThemeSelect}
            />
          </div>
          <SlideList
            slides={slides}
            selectedId={selectedSlideId}
            onSelect={handleSelect}
            onReorder={handleReorder}
            onAddSlide={handleAddSlide}
            onDeleteSlide={handleDeleteSlide}
          />
        </aside>

        {/* Right pane — editor */}
        <section
          aria-label="Slide editor"
          className="min-h-[60vh] rounded-2xl border border-border bg-card/40 p-4 sm:p-6"
        >
          {slidesQuery.isLoading ? (
            <EditorSkeleton slim />
          ) : slidesQuery.isError ? (
            <ErrorState
              title={copy.errors.generic}
              subtitle="Could not load slides."
              className="mx-auto max-w-md"
            />
          ) : slides.length === 0 ? (
            <EmptyState
              title={copy.editor.slidesEmpty}
              subtitle={copy.editor.reorderHint}
              icon={<Plus className="h-5 w-5" />}
              action={
                <Button type="button" onClick={() => handleAddSlide('intro')}>
                  <Plus className="h-4 w-4" />
                  {copy.editor.addSlide}
                </Button>
              }
              className="mx-auto max-w-md"
            />
          ) : selectedSlide ? (
            <SlideEditor
              key={selectedSlide.id}
              slide={selectedSlide}
              wrappedId={wrappedId}
              saving={saveStatus}
              onChange={(input) => handleChange(selectedSlide.id, input)}
            />
          ) : (
            <EmptyState
              title={copy.editor.slidesEmpty}
              className="mx-auto max-w-md"
            />
          )}
        </section>
      </div>

      {/* Mobile slide-list drawer */}
      {mobileListOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Slides"
        >
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileListOpen(false)}
            aria-hidden
          />
          <div className="bg-background absolute left-0 top-0 flex h-full w-[88%] max-w-[360px] flex-col p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-title">Slides</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close"
                onClick={() => setMobileListOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="mb-4 rounded-2xl border border-border bg-card/40 p-3">
                <p className="mb-2 px-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Theme
                </p>
                <ThemePicker
                  currentThemeId={currentThemeId}
                  onSelect={handleThemeSelect}
                />
              </div>
              <SlideList
                slides={slides}
                selectedId={selectedSlideId}
                onSelect={handleSelect}
                onReorder={handleReorder}
                onAddSlide={handleAddSlide}
                onDeleteSlide={handleDeleteSlide}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Preview overlay (full-screen StoryViewer) */}
      {previewOpen && viewerSlides.length > 0 ? (
        <StoryViewer
          slides={viewerSlides}
          theme={theme}
          onClose={() => setPreviewOpen(false)}
        />
      ) : null}

      {/* Share sheet (QR + copy + WhatsApp + email + scheduled send) */}
      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        url={typeof window !== 'undefined' ? `${window.location.origin}/w/${wrapped.shareSlug}` : `/w/${wrapped.shareSlug}`}
        title={wrapped.title}
        wrappedId={wrapped.id}
      />
    </div>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────

function EditorSkeleton({ slim = false }: { slim?: boolean }) {
  return (
    <div className={cn('grid gap-6', slim ? '' : 'lg:grid-cols-[320px_1fr]')}>
      {!slim ? (
        <aside className="hidden lg:block" aria-hidden>
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        </aside>
      ) : null}
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  )
}
