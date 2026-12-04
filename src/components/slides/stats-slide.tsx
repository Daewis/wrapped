'use client'

/**
 * Stats slide — "a year in numbers".
 *
 * Renders `content.stats` as large tabular-numeric counters. Each value is
 * parsed for a leading number; if present, we animate from 0 to that number
 * over 1.2s using Framer Motion's `useMotionValue` + `animate`. Non-numeric
 * values (like "∞ hugs") render without animation.
 *
 * The numeric portion is animated while any prefix/suffix (e.g. "$", " trips",
 * "%") is preserved.
 */

import { useEffect, useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'framer-motion'
import type { SlideContent } from '@/lib/validators/slides'
import type { SlideComponentProps } from './index'

type Stat = { label: string; value: string }

type Parsed = {
  num: number | null
  prefix: string
  suffix: string
}

/** Pull the leading numeric portion out of a value like "12 trips" or "$3.50". */
function parseStatValue(raw: string): Parsed {
  const match = raw.match(/^([^\d-]*)(-?\d+(?:\.\d+)?)(.*)$/)
  if (!match) return { num: null, prefix: '', suffix: '' }
  return {
    prefix: match[1] || '',
    num: parseFloat(match[2]),
    suffix: match[3] || '',
  }
}

function formatNumber(value: number, target: number): string {
  // Match the source precision — integers stay integers, one-decimal floats
  // keep one decimal.
  const decimals = Number.isInteger(target) ? 0 : 1
  return value.toFixed(decimals)
}

function StatCounter({
  stat,
  delay,
  accent,
  onGradientMuted,
}: {
  stat: Stat
  delay: number
  accent: string
  onGradientMuted: string
}) {
  const reduceMotion = useReducedMotion()
  const { num, prefix, suffix } = parseStatValue(stat.value)
  const mv = useMotionValue(0)
  // Holds the animated numeric value (or null if the animation hasn't run yet).
  const [animatedValue, setAnimatedValue] = useState<number | null>(null)

  // The animation effect. setState only happens inside `onUpdate` (an async
  // animation callback), never synchronously in the effect body — that would
  // trip the `react-hooks/set-state-in-effect` rule.
  useEffect(() => {
    if (num === null || reduceMotion) return
    mv.set(0)
    const controls = animate(mv, num, {
      duration: 1.2,
      ease: 'easeOut',
      delay,
      onUpdate: (v) => setAnimatedValue(v),
    })
    return () => controls.stop()
  }, [num, reduceMotion, mv, delay])

  // Derive the display value: animate if numeric, else show the raw value.
  const display =
    num === null || reduceMotion
      ? stat.value
      : `${prefix}${formatNumber(animatedValue ?? 0, num)}${suffix}`

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: 'easeOut' }}
      className="flex flex-col gap-2 text-center sm:text-left"
    >
      <div className="text-stat leading-none" style={{ color: accent }}>
        {display}
      </div>
      <div
        className="text-xs sm:text-sm uppercase tracking-wide"
        style={{ color: onGradientMuted }}
      >
        {stat.label}
      </div>
    </motion.div>
  )
}

export function StatsSlide({ slide, theme }: SlideComponentProps) {
  const content = slide.content as SlideContent<'stats'>
  const stats: Stat[] = content.stats ?? []

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  return (
    <section
      className="w-full h-full overflow-y-auto scroll-none flex flex-col items-center justify-center gap-8 px-5 py-10 sm:px-10"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Stats slide"
    >
      <h2 className="text-headline text-center">A year in numbers.</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8 w-full max-w-5xl">
        {stats.map((s, i) => (
          <StatCounter
            key={`${s.label}-${i}`}
            stat={s}
            delay={i * 0.08}
            accent={theme.accent}
            onGradientMuted={onGradientMuted}
          />
        ))}
      </div>
    </section>
  )
}
