'use client'

/**
 * Outro slide.
 *
 * Closing slide: large `content.title`, optional `content.message`, and a CTA
 * button linking to `/create`. When the `celebrate` prop is passed (the viewer
 * wires it on the last slide), a subtle confetti animation of 20 small coloured
 * divs falls behind the content. No external confetti library — pure Framer
 * Motion. Respects `prefers-reduced-motion` (no confetti when set).
 */

import { useMemo } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import type { SlideContent } from '@/lib/validators/slides'
import type { SlideComponentProps } from './index'

type ConfettiPiece = {
  id: number
  x: number
  delay: number
  duration: number
  color: string
  size: number
  rotate: number
}

function Confetti({
  accent,
  accent2,
}: {
  accent: string
  accent2: string
}) {
  const reduceMotion = useReducedMotion()
  const pieces = useMemo<ConfettiPiece[]>(() => {
    const colors = [accent, accent2, '#FFFFFF', '#FFE3A0']
    return Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: (i / 20) * 100 + (Math.random() * 5 - 2.5),
      delay: Math.random() * 0.6,
      duration: 2.4 + Math.random() * 1.6,
      color: colors[i % colors.length],
      size: 8 + Math.random() * 8,
      rotate: Math.random() * 360,
    }))
  }, [accent, accent2])

  if (reduceMotion) return null

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -40, opacity: 0, rotate: p.rotate }}
          animate={{
            y: '110vh',
            opacity: [0, 1, 1, 0.9],
            rotate: p.rotate + 360,
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: 'easeIn',
            repeat: Infinity,
            repeatDelay: 1.5,
          }}
          style={{
            position: 'absolute',
            left: `${p.x}%`,
            width: p.size,
            height: p.size * 0.6,
            background: p.color,
            borderRadius: 2,
          }}
        />
      ))}
    </div>
  )
}

export function OutroSlide({ slide, theme, celebrate }: SlideComponentProps) {
  const reduceMotion = useReducedMotion()
  const content = slide.content as SlideContent<'outro'>

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  return (
    <section
      className="relative w-full h-full flex flex-col items-center justify-center gap-6 px-6 py-12 text-center overflow-hidden"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Outro slide"
    >
      {celebrate ? <Confetti accent={theme.accent} accent2={theme.accent2} /> : null}

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="relative z-10 flex flex-col items-center gap-4 max-w-md"
      >
        <h2 className="text-display">{content.title}</h2>
        {content.message ? (
          <p className="text-lead" style={{ color: onGradientMuted }}>
            {content.message}
          </p>
        ) : null}
        <Button
          asChild
          size="lg"
          className="mt-4 min-h-[44px] text-base"
          style={{
            background: theme.accent,
            color: '#FFFFFF',
          }}
        >
          <a href="/create">{content.cta || 'Make your own wrapped'}</a>
        </Button>
      </motion.div>
    </section>
  )
}
