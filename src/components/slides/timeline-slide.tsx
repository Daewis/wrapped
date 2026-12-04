'use client'

/**
 * Timeline slide.
 *
 * Renders `content.items` as a vertical timeline. Each item has a circle on a
 * vertical line, the date above (small, accent colour), the title (medium
 * weight), and an optional note (muted). Items animate in with a stagger as
 * the slide appears.
 */

import { motion, useReducedMotion, type Variants } from 'framer-motion'
import type { SlideContent } from '@/lib/validators/slides'
import type { SlideComponentProps } from './index'

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, x: -16 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.45, ease: 'easeOut' },
  },
}

export function TimelineSlide({ slide, theme }: SlideComponentProps) {
  const reduceMotion = useReducedMotion()
  const content = slide.content as SlideContent<'timeline'>
  const items = content.items ?? []

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  return (
    <section
      className="w-full h-full overflow-y-auto scroll-none flex flex-col items-center justify-center px-5 py-10 sm:px-10"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Timeline slide"
    >
      <motion.ol
        variants={containerVariants}
        initial={reduceMotion ? false : 'hidden'}
        animate="show"
        className="relative w-full max-w-xl flex flex-col gap-6 pl-8 sm:pl-10"
      >
        {/* Vertical line */}
        <div
          aria-hidden
          className="absolute left-2 sm:left-3 top-2 bottom-2 w-[2px]"
          style={{ background: 'rgba(255,255,255,0.25)' }}
        />
        {items.map((it, i) => (
          <motion.li key={`${it.date}-${i}`} variants={itemVariants} className="relative">
            <span
              aria-hidden
              className="absolute -left-8 sm:-left-10 top-1.5 grid place-items-center"
              style={{ width: 14, height: 14 }}
            >
              <span
                className="block rounded-full"
                style={{
                  width: 12,
                  height: 12,
                  background: theme.accent,
                  boxShadow: '0 0 0 4px rgba(255,255,255,0.18)',
                }}
              />
            </span>
            <p
              className="text-xs uppercase tracking-wider font-semibold mb-1"
              style={{ color: theme.accent }}
            >
              {it.date}
            </p>
            <h3 className="font-display text-lg sm:text-xl font-medium leading-snug">
              {it.title}
            </h3>
            {it.note ? (
              <p
                className="mt-1 text-sm leading-relaxed"
                style={{ color: onGradientMuted }}
              >
                {it.note}
              </p>
            ) : null}
          </motion.li>
        ))}
      </motion.ol>
    </section>
  )
}
