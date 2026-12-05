'use client'

/**
 * Countdown — for sealed wrappeds.
 *
 * Renders a centered countdown (days / hours / minutes / seconds remaining)
 * with big tabular numerals. Updates every second. Below the countdown we
 * surface `copy.viewer.sealed.title` and `copy.viewer.sealed.subtitle`. The
 * colon separators blink subtly (respecting `prefers-reduced-motion`).
 *
 * Once `unlockAt` has passed, renders a simple "unlocked" state — the parent
 * can swap this out for the real viewer.
 */

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { copy } from '@/lib/copy'
import type { OccasionTheme } from '@/templates'

export type CountdownProps = {
  unlockAt: Date
  theme?: OccasionTheme
}

type Remaining = {
  days: number
  hours: number
  minutes: number
  seconds: number
  totalMs: number
}

function getRemaining(target: number, now: number): Remaining {
  const totalMs = Math.max(0, target - now)
  const days = Math.floor(totalMs / (1000 * 60 * 60 * 24))
  const hours = Math.floor((totalMs / (1000 * 60 * 60)) % 24)
  const minutes = Math.floor((totalMs / (1000 * 60)) % 60)
  const seconds = Math.floor((totalMs / 1000) % 60)
  return { days, hours, minutes, seconds, totalMs }
}

function pad(n: number): string {
  return n.toString().padStart(2, '0')
}

function TimeUnit({
  value,
  label,
  accent,
  onGradient,
  onGradientMuted,
}: {
  value: string
  label: string
  accent: string
  onGradient: string
  onGradientMuted: string
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="font-display font-bold tabular-nums leading-none"
        style={{
          color: onGradient,
          fontSize: 'clamp(2.5rem, 12vw, 5rem)',
        }}
        aria-hidden
      >
        {value}
      </div>
      <div
        className="text-xs uppercase tracking-[0.2em] font-medium"
        style={{ color: onGradientMuted }}
      >
        {label}
      </div>
    </div>
  )
}

function BlinkingColon({ color }: { color: string }) {
  const reduceMotion = useReducedMotion()
  if (reduceMotion) {
    return (
      <span aria-hidden style={{ color }}>
        :
      </span>
    )
  }
  return (
    <motion.span
      aria-hidden
      style={{ color }}
      animate={{ opacity: [1, 0.25, 1] }}
      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      :
    </motion.span>
  )
}

export function Countdown({ unlockAt, theme }: CountdownProps) {
  const target = unlockAt.getTime()
  const [now, setNow] = useState<number>(() => Date.now())
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const remaining = getRemaining(target, now)
  const unlocked = remaining.totalMs <= 0

  const gradient = theme?.gradient ?? 'linear-gradient(135deg, #7C5CFF 0%, #FF5C8A 100%)'
  const onGradient = theme?.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme?.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'
  const accent = theme?.accent ?? '#FF5C8A'

  const labelMap = {
    days: 'Days',
    hours: 'Hours',
    minutes: 'Mins',
    seconds: 'Secs',
  }

  return (
    <section
      className="relative w-full min-h-[100dvh] flex flex-col items-center justify-center gap-8 px-6 py-12 text-center overflow-hidden"
      style={{ background: gradient, color: onGradient }}
      aria-label="Sealed wrapped countdown"
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="relative z-10 flex flex-col items-center gap-8 w-full max-w-2xl"
      >
        <div className="flex flex-col gap-2">
          <p
            className="text-xs sm:text-sm uppercase tracking-[0.22em] font-medium"
            style={{ color: accent }}
          >
            {copy.viewer.sealed.subtitle}
          </p>
          <h1 className="text-headline">{copy.viewer.sealed.title}</h1>
        </div>

        {unlocked ? (
          <p
            className="font-display text-2xl sm:text-3xl"
            style={{ color: onGradient }}
          >
            It is time. Tap to open.
          </p>
        ) : (
          <div
            className="flex items-start justify-center gap-2 sm:gap-4 w-full"
            role="timer"
            aria-live="polite"
            aria-atomic="true"
            aria-label={`${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes, ${remaining.seconds} seconds remaining`}
          >
            <TimeUnit
              value={pad(remaining.days)}
              label={labelMap.days}
              accent={accent}
              onGradient={onGradient}
              onGradientMuted={onGradientMuted}
            />
            <div
              className="font-display font-bold leading-none self-start pt-2 sm:pt-3"
              style={{
                color: onGradient,
                fontSize: 'clamp(2rem, 10vw, 4rem)',
              }}
            >
              <BlinkingColon color={onGradient} />
            </div>
            <TimeUnit
              value={pad(remaining.hours)}
              label={labelMap.hours}
              accent={accent}
              onGradient={onGradient}
              onGradientMuted={onGradientMuted}
            />
            <div
              className="font-display font-bold leading-none self-start pt-2 sm:pt-3"
              style={{
                color: onGradient,
                fontSize: 'clamp(2rem, 10vw, 4rem)',
              }}
            >
              <BlinkingColon color={onGradient} />
            </div>
            <TimeUnit
              value={pad(remaining.minutes)}
              label={labelMap.minutes}
              accent={accent}
              onGradient={onGradient}
              onGradientMuted={onGradientMuted}
            />
            <div
              className="font-display font-bold leading-none self-start pt-2 sm:pt-3"
              style={{
                color: onGradient,
                fontSize: 'clamp(2rem, 10vw, 4rem)',
              }}
            >
              <BlinkingColon color={onGradient} />
            </div>
            <TimeUnit
              value={pad(remaining.seconds)}
              label={labelMap.seconds}
              accent={accent}
              onGradient={onGradient}
              onGradientMuted={onGradientMuted}
            />
          </div>
        )}

        <p
          className="text-sm max-w-md"
          style={{ color: onGradientMuted }}
        >
          {unlockAt.toLocaleString(undefined, {
            dateStyle: 'long',
            timeStyle: 'short',
          })}
        </p>
      </motion.div>
    </section>
  )
}
