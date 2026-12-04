'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Shimmer — a branded skeleton placeholder.
 *
 * Replaces the flat shadcn <Skeleton> on key surfaces (dashboard cards,
 * editor panes, slide list) with a slow gradient sweep. The sweep respects
 * prefers-reduced-motion (becomes a static dim block).
 *
 * Use <Shimmer className="h-5 w-2/3" /> anywhere you would use <Skeleton>.
 */

export function Shimmer({
  className,
  rounded = 'rounded-md',
}: {
  className?: string
  rounded?: string
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden bg-surface-2/80',
        rounded,
        className,
      )}
      aria-hidden
    >
      <div className="shimmer-sweep absolute inset-0" />
    </div>
  )
}

/** Convenience wrapper that renders N shimmer cards for list loading states. */
export function ShimmerList({
  count = 4,
  className,
  itemClassName,
}: {
  count?: number
  className?: string
  itemClassName?: string
}) {
  return (
    <div className={className} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <Shimmer key={i} className={itemClassName} />
      ))}
    </div>
  )
}
