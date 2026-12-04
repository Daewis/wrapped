'use client'

/**
 * Intro slide — the cover.
 *
 * Full-bleed cover image (first media item) with a dark gradient overlay for
 * legibility, big display title, optional "For {recipient}" eyebrow, and a
 * subtitle. Title springs in with Framer Motion; all motion respects
 * `prefers-reduced-motion`.
 */

import { motion, useReducedMotion } from 'framer-motion'
import type { SlideContent } from '@/lib/validators/slides'
import type { SlideComponentProps } from './index'

export function IntroSlide({ slide, theme }: SlideComponentProps) {
  const reduceMotion = useReducedMotion()
  const content = slide.content as SlideContent<'intro'>
  const cover = slide.media.find((m) => m.type === 'image')

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  return (
    <section
      className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center px-6 py-12 text-center"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Intro slide"
    >
      {cover && (
        <>
          <img
            src={cover.url}
            alt={cover.altText ?? content.title ?? ''}
            className="absolute inset-0 w-full h-full object-cover"
            loading="eager"
            decoding="async"
          />
          {/* Dark gradient overlay for legibility */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.30) 40%, rgba(0,0,0,0.70) 100%)',
            }}
          />
        </>
      )}

      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center gap-4">
        {content.recipient ? (
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="text-xs sm:text-sm uppercase tracking-[0.22em] font-medium"
            style={{ color: onGradientMuted }}
          >
            For {content.recipient}
          </motion.p>
        ) : null}

        <motion.h1
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="text-display"
          style={{ color: onGradient }}
        >
          {content.title}
        </motion.h1>

        {content.subtitle ? (
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
            className="text-lead max-w-md"
            style={{ color: onGradientMuted }}
          >
            {content.subtitle}
          </motion.p>
        ) : null}
      </div>
    </section>
  )
}
