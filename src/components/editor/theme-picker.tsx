'use client'

/**
 * ThemePicker — horizontal scroll of the 7 occasion themes.
 *
 * Each swatch shows the template's gradient with its emoji and name below.
 * The currently-selected theme gets a brand ring. Clicking a swatch calls
 * `onSelect(themeId)`.
 */

import * as React from 'react'
import { templateList } from '@/templates'
import { cn } from '@/lib/utils'

export type ThemePickerProps = {
  currentThemeId: string
  onSelect: (themeId: string) => void
  className?: string
}

export function ThemePicker({
  currentThemeId,
  onSelect,
  className,
}: ThemePickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Occasion theme"
      className={cn(
        'scroll-thin -mx-1 flex gap-3 overflow-x-auto px-1 pb-1',
        className,
      )}
    >
      {templateList.map((t) => {
        const selected = t.id === currentThemeId
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={t.name}
            onClick={() => onSelect(t.id)}
            className={cn(
              'group flex w-[88px] shrink-0 flex-col items-center gap-2 rounded-xl p-2 text-center transition',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selected ? 'bg-surface/60' : 'hover:bg-surface/40',
            )}
          >
            <span
              className={cn(
                'block h-14 w-full rounded-lg ring-offset-2 ring-offset-background transition',
                'ring-2',
                selected
                  ? 'ring-brand'
                  : 'ring-transparent group-hover:ring-border',
              )}
              style={{ backgroundImage: t.theme.gradient }}
            >
              <span className="flex h-full w-full items-center justify-center text-xl">
                <span aria-hidden>{t.emoji}</span>
              </span>
            </span>
            <span
              className={cn(
                'text-xs font-medium leading-tight',
                selected ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {t.name}
            </span>
          </button>
        )
      })}
    </div>
  )
}
