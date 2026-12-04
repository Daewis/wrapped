'use client'

/**
 * Letter slide.
 *
 * Renders `content.body` as a multi-paragraph letter. We use `whitespace-pre-wrap`
 * to preserve line breaks the writer intended, and Fraunces (`.font-display` via
 * the `font-display` utility) for an intimate, hand-written feel. Signoff is
 * right-aligned below. Max-width 36rem, centered, generous line-height.
 */

import { motion, useReducedMotion } from 'framer-motion'
import type { SlideContent } from '@/lib/validators/slides'
import type { SlideComponentProps } from './index'

export function LetterSlide({ slide, theme }: SlideComponentProps) {
  const reduceMotion = useReducedMotion()
  const content = slide.content as SlideContent<'letter'>

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  return (
    <section
      className="w-full h-full overflow-y-auto scroll-none flex flex-col items-center justify-center px-5 py-12 sm:px-10"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Letter slide"
    >
      <motion.article
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="font-display max-w-[36rem] w-full"
        style={{
          fontSize: 'clamp(1.1rem, 1rem + 0.6vw, 1.4rem)',
          lineHeight: 1.7,
        }}
      >
        <p className="whitespace-pre-wrap">{content.body}</p>
        {content.signoff ? (
          <p
            className="mt-6 text-right italic"
            style={{ color: onGradientMuted }}
          >
            {content.signoff}
          </p>
        ) : null}
      </motion.article>
    </section>
  )
}
