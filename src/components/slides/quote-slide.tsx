'use client'

/**
 * Quote slide.
 *
 * A single large quote: a stylised opening quote mark (giant, in
 * `theme.accent`, low opacity) sits behind the quote text (`.text-headline`),
 * with the author below in muted small caps. Centered vertically and
 * horizontally.
 */

import { motion, useReducedMotion } from 'framer-motion'
import type { SlideContent } from '@/lib/validators/slides'
import type { SlideComponentProps } from './index'

export function QuoteSlide({ slide, theme }: SlideComponentProps) {
  const reduceMotion = useReducedMotion()
  const content = slide.content as SlideContent<'quote'>

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  return (
    <section
      className="w-full h-full flex items-center justify-center px-6 py-12"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Quote slide"
    >
      <motion.blockquote
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="relative max-w-3xl w-full text-center flex flex-col items-center gap-4"
      >
        <span
          aria-hidden
          className="absolute -top-16 sm:-top-20 left-1/2 -translate-x-1/2 font-display select-none pointer-events-none"
          style={{
            color: theme.accent,
            opacity: 0.35,
            fontSize: 'clamp(8rem, 20vw, 12rem)',
            lineHeight: 1,
          }}
        >
          &ldquo;
        </span>
        <p className="relative text-headline leading-snug">{content.text}</p>
        {content.author ? (
          <footer
            className="relative text-xs sm:text-sm uppercase tracking-[0.22em]"
            style={{ color: onGradientMuted }}
          >
            &mdash; {content.author}
          </footer>
        ) : null}
      </motion.blockquote>
    </section>
  )
}
