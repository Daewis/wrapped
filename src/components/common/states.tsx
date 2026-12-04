'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * EmptyState — designed empty states for every list-shaped surface.
 * Per the spec: every screen has a designed empty, loading, and error state.
 */
export function EmptyState({
  icon,
  title,
  subtitle,
  action,
  className,
}: {
  icon?: React.ReactNode
  title: string
  subtitle?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-surface/40 p-10 text-center',
        className,
      )}
    >
      {icon ? (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-gradient text-white">
          {icon}
        </div>
      ) : null}
      <h3 className="text-title">{title}</h3>
      {subtitle ? <p className="max-w-sm text-lead">{subtitle}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong.',
  subtitle = 'Try again in a moment?',
  action,
  className,
}: {
  title?: string
  subtitle?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-danger/30 bg-danger/5 p-10 text-center',
        className,
      )}
    >
      <h3 className="text-title text-danger">{title}</h3>
      {subtitle ? <p className="max-w-sm text-lead">{subtitle}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}

export function LoadingState({ label = 'Loading…', className }: { label?: string; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-center justify-center gap-3 rounded-2xl border border-border bg-surface/40 p-10 text-muted-foreground',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      <span className="text-sm">{label}</span>
    </div>
  )
}
