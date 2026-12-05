'use client'

/**
 * /create — occasion picker.
 *
 * Auth gate via useMe(). Renders a responsive grid of occasion cards. Each
 * card shows the template's emoji, name, and blurb, with the template's
 * gradient as a hover background. Clicking opens a Dialog that asks for the
 * wrapped's title (prefilled with "My {template.name} Wrapped"). Submitting
 * calls useCreateWrapped().mutateAsync(...) and routes to /edit/{id}.
 *
 * The "custom" template is broken out below the grid as a divider block so the
 * curated occasions feel like the primary path.
 */

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react'
import { useMe, useCreateWrapped } from '@/hooks/use-wrapped'
import { ApiClientError } from '@/lib/api-client'
import { createWrappedSchema, type CreateWrappedInput } from '@/lib/validators/wrapped'
import { templateList, customTemplate, type OccasionTemplate } from '@/templates'
import { copy } from '@/lib/copy'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { LoadingState } from '@/components/common/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export default function CreatePage() {
  const router = useRouter()
  const { toast } = useToast()
  const me = useMe()
  const createWrapped = useCreateWrapped()

  const [openTemplate, setOpenTemplate] = React.useState<OccasionTemplate | null>(null)

  // Auth gate.
  React.useEffect(() => {
    if (me.isLoading) return
    if (me.isError || !me.data?.user) {
      router.replace('/login')
    }
  }, [me.isLoading, me.isError, me.data, router])

  if (me.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingState label="Checking your session…" />
      </div>
    )
  }
  if (!me.data?.user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingState label={copy.errors.unauthorized} />
      </div>
    )
  }

  const handleCreate = async (input: CreateWrappedInput) => {
    try {
      const res = await createWrapped.mutateAsync(input)
      toast({ title: copy.toast.created })
      router.push(`/edit/${res.wrapped.id}`)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: copy.toast.error,
        description:
          err instanceof ApiClientError ? err.message : copy.errors.generic,
      })
    }
  }

  // Curated occasions (everything except the custom template, which gets its
  // own block below the grid).
  const occasions = templateList.filter((t) => t.id !== customTemplate.id)

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-col gap-3">
        <Link
          href="/dashboard"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {copy.create.back}
        </Link>
        <h1 className="text-headline">{copy.create.title}</h1>
        <p className="text-lead max-w-md">{copy.create.subtitle}</p>
      </header>

      {/* Occasion grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {occasions.map((tpl) => (
          <OccasionCard
            key={tpl.id}
            template={tpl}
            onPick={() => setOpenTemplate(tpl)}
          />
        ))}
      </div>

      {/* Custom block */}
      <div className="mt-2 border-t border-dashed border-border pt-6">
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-card/40 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span
              className="grid h-12 w-12 place-items-center rounded-full text-2xl"
              style={{ background: customTemplate.theme.gradient }}
              aria-hidden
            >
              {customTemplate.emoji}
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-title">{copy.create.customLabel}</h2>
              <p className="text-sm text-muted-foreground">{copy.create.customBlurb}</p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => setOpenTemplate(customTemplate)}
            className="w-full sm:w-auto"
          >
            <Sparkles className="h-4 w-4" />
            {copy.create.cta}
          </Button>
        </div>
      </div>

      {/* Title dialog */}
      <TitleDialog
        template={openTemplate}
        onClose={() => setOpenTemplate(null)}
        onSubmit={handleCreate}
        submitting={createWrapped.isPending}
      />
    </div>
  )
}

// ─── Occasion card ──────────────────────────────────────────────────────────

function OccasionCard({
  template,
  onPick,
}: {
  template: OccasionTemplate
  onPick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(
        'group relative flex flex-col items-start gap-3 overflow-hidden rounded-2xl border border-border bg-card/50 p-5 text-left transition',
        'hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      )}
      aria-label={`Start a ${template.name} wrapped`}
    >
      {/* Hover gradient backdrop — fades in on hover for a subtle theme preview */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-20"
        style={{ background: template.theme.gradient }}
        aria-hidden
      />

      <span
        className="relative grid h-14 w-14 place-items-center rounded-2xl bg-surface/80 text-3xl transition group-hover:scale-110"
        aria-hidden
      >
        {template.emoji}
      </span>
      <div className="relative flex flex-col gap-1">
        <h3 className="text-title">{template.name}</h3>
        <p className="text-sm text-muted-foreground">{template.blurb}</p>
      </div>
    </button>
  )
}

// ─── Title dialog ───────────────────────────────────────────────────────────

type TitleDialogProps = {
  template: OccasionTemplate | null
  onClose: () => void
  onSubmit: (input: CreateWrappedInput) => void | Promise<void>
  submitting: boolean
}

function TitleDialog({ template, onClose, onSubmit, submitting }: TitleDialogProps) {
  const defaultTitle = template ? `My ${template.name} Wrapped` : ''

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ title: string }>({
    resolver: zodResolver(createWrappedSchema.pick({ title: true })),
    defaultValues: { title: defaultTitle },
    values: { title: defaultTitle },
  })

  // Reset the field whenever a new template is opened so the prefilled title
  // matches the picked occasion.
  React.useEffect(() => {
    if (template) {
      reset({ title: `My ${template.name} Wrapped` })
    }
  }, [template, reset])

  const submit = handleSubmit((values) => {
    if (!template) return
    void onSubmit({
      title: values.title,
      occasion: template.id as CreateWrappedInput['occasion'],
      templateId: template.id,
    })
  })

  return (
    <Dialog
      open={Boolean(template)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {template ? (
              <>
                <span aria-hidden className="text-xl">
                  {template.emoji}
                </span>
                {template.name}
              </>
            ) : null}
          </DialogTitle>
          <DialogDescription>
            Give your wrapped a title. You can change it later.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              autoFocus
              autoComplete="off"
              placeholder="My Wrapped"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'title-error' : undefined}
              {...register('title')}
            />
            {errors.title ? (
              <p id="title-error" className="text-xs text-danger">
                {errors.title.message}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {copy.create.cta}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
