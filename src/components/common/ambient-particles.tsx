'use client'

import * as React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

/**
 * AmbientParticles — subtle, decorative particle field for hero/section
 * backgrounds. Driven by the `occasion` prop:
 *
 *   - 'snow'    → drifting down (Christmas)
 *   - 'sparks'  → rising up (New Year, birthday)
 *   - 'petals'  → drifting down with rotation (anniversary)
 *   - 'confetti' → falling with rotation (default / celebratory)
 *   - 'stars'   → twinkling in place (graduation, year in review)
 *
 * Pure CSS/Framer Motion — no canvas, no library. Each particle is a small
 * div animated via Framer Motion. Respects prefers-reduced-motion (renders
 * nothing in that case).
 *
 * Particle count is capped at 24 for performance on low-end devices.
 */

export type Occasion = 'snow' | 'sparks' | 'petals' | 'confetti' | 'stars'

type Particle = {
  id: number
  x: number
  size: number
  delay: number
  duration: number
  drift: number
  rotate: number
  color: string
}

const PALETTES: Record<Occasion, string[]> = {
  snow: ['rgba(255,255,255,0.9)', 'rgba(245,243,255,0.7)'],
  sparks: ['#FFC857', '#FF5C8A', '#FFFFFF'],
  petals: ['#FF5C8A', '#FFE3E3', '#FFC857'],
  confetti: ['#7C5CFF', '#FF5C8A', '#FFC857', '#2ED47A', '#FFFFFF'],
  stars: ['#FFC857', '#FFFFFF', '#7C5CFF'],
}

const COUNT = 24

function seededRandom(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function useParticles(occasion: Occasion) {
  return React.useMemo<Particle[]>(() => {
    const rng = seededRandom(occasion.length * 1000)
    const colors = PALETTES[occasion]
    return Array.from({ length: COUNT }, (_, i) => ({
      id: i,
      x: rng() * 100,
      size: 4 + rng() * 8,
      delay: rng() * 4,
      duration: 6 + rng() * 8,
      drift: (rng() - 0.5) * 40,
      rotate: rng() * 360,
      color: colors[i % colors.length],
    }))
  }, [occasion])
}

function ParticleShape({ p, occasion }: { p: Particle; occasion: Occasion }) {
  const reduceMotion = useReducedMotion()
  if (reduceMotion) return null

  const shape = (() => {
    switch (occasion) {
      case 'snow':
      case 'stars':
        return (
          <span
            className="block rounded-full"
            style={{
              width: p.size,
              height: p.size,
              background: p.color,
              opacity: occasion === 'stars' ? 0.6 : 0.85,
              boxShadow: occasion === 'stars' ? `0 0 ${p.size * 1.5}px ${p.color}` : 'none',
            }}
          />
        )
      case 'sparks':
        return (
          <span
            className="block rounded-full"
            style={{
              width: p.size * 0.6,
              height: p.size * 0.6,
              background: p.color,
              boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
              opacity: 0.9,
            }}
          />
        )
      case 'petals':
      case 'confetti':
      default:
        return (
          <span
            className="block"
            style={{
              width: p.size,
              height: p.size * 0.6,
              background: p.color,
              borderRadius: 2,
              opacity: 0.85,
            }}
          />
        )
    }
  })()

  // Direction of motion: snow/petals/confetti fall; sparks rise; stars twinkle.
  const isRising = occasion === 'sparks'
  const isTwinkle = occasion === 'stars'

  const animate = isTwinkle
    ? {
        opacity: [0.2, 1, 0.2],
        scale: [0.8, 1.2, 0.8],
      }
    : isRising
      ? {
          y: ['110vh', '-10vh'],
          x: [0, p.drift, 0],
          opacity: [0, 1, 1, 0],
          rotate: p.rotate,
        }
      : {
          y: ['-10vh', '110vh'],
          x: [0, p.drift, 0],
          opacity: [0, 1, 1, 0],
          rotate: p.rotate,
        }

  return (
    <motion.span
      className="absolute"
      style={{ left: `${p.x}%`, top: 0 }}
      initial={{ opacity: 0 }}
      animate={animate}
      transition={{
        duration: p.duration,
        delay: p.delay,
        repeat: Infinity,
        ease: isTwinkle ? 'easeInOut' : 'linear',
      }}
    >
      {shape}
    </motion.span>
  )
}

export function AmbientParticles({
  occasion = 'confetti',
  className,
  ariaHidden = true,
}: {
  occasion?: Occasion
  className?: string
  ariaHidden?: boolean
}) {
  const particles = useParticles(occasion)
  const reduceMotion = useReducedMotion()
  if (reduceMotion) return null

  return (
    <div
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      aria-hidden={ariaHidden}
    >
      {particles.map((p) => (
        <ParticleShape key={p.id} p={p} occasion={occasion} />
      ))}
    </div>
  )
}
