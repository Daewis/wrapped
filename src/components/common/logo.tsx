'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Wrapped logo — a stylised "gift being unwrapped" mark.
 * Inline SVG so it inherits currentColor and scales with font-size.
 */
export function Logo({
  className,
  size = 28,
}: {
  className?: string
  size?: number
}) {
  return (
    <span
      className={cn('inline-flex items-center gap-2', className)}
      style={{ fontSize: size }}
      aria-label="Wrapped"
    >
      <svg
        viewBox="0 0 32 32"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wrappedLogo" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--brand)" />
            <stop offset="1" stopColor="var(--brand-accent)" />
          </linearGradient>
        </defs>
        {/* Ribbon loop */}
        <path
          d="M16 7c-2-3-7-3-7 1 0 2 2 4 7 5 5-1 7-3 7-5 0-4-5-4-7-1Z"
          fill="url(#wrappedLogo)"
        />
        {/* Box */}
        <rect x="6" y="14" width="20" height="13" rx="2" fill="url(#wrappedLogo)" opacity="0.9" />
        {/* Ribbon vertical */}
        <rect x="14.5" y="14" width="3" height="13" fill="white" opacity="0.85" />
        {/* Ribbon horizontal */}
        <rect x="6" y="18.5" width="20" height="2.5" fill="white" opacity="0.85" />
      </svg>
      <span
        className="font-display font-semibold tracking-tight"
        style={{ fontSize: size * 0.7 }}
      >
        Wrapped
      </span>
    </span>
  )
}
