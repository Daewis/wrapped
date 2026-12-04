'use client'

/**
 * Letter slide.
 *
 * Renders `content.body` as a multi-paragraph letter. We use `whitespace-pre-wrap`
 * to preserve line breaks the writer intended, and Fraunces (`.font-display` via
 * the `font-display` utility) for an intimate, hand-written feel. Signoff is
 * right-aligned below. Max-width 36rem, centered, generous line-height.
 *
 * A "Read aloud" button uses the Web Speech API to narrate the letter — useful
 * for accessibility and for moments when the recipient would rather hear than
 * read. The button hides itself on browsers without speechSynthesis support.
 */

import { motion, useReducedMotion, AnimatePresence } from 'framer-motion'
import { Pause, Volume2 } from 'lucide-react'
import type { SlideContent } from '@/lib/validators/slides'
import { useTts } from '@/hooks/use-tts'
import type { SlideComponentProps } from './index'

export function LetterSlide({ slide, theme }: SlideComponentProps) {
  const reduceMotion = useReducedMotion()
  const content = slide.content as SlideContent<'letter'>
  const tts = useTts()

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  const toggleReadAloud = () => {
    if (tts.speaking) {
      tts.stop()
      return
    }
    const fullText = [content.body, content.signoff].filter(Boolean).join('\n\n')
    tts.speak(fullText, { rate: 0.9 })
  }

  return (
    <section
      className="w-full h-full overflow-y-auto scroll-none flex flex-col items-center justify-center px-5 py-12 sm:px-10"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Letter slide"
    >
      {tts.supported ? (
        <button
          type="button"
          onClick={toggleReadAloud}
          className="mb-5 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium backdrop-blur-sm transition min-h-[36px]"
          style={{
            background: 'rgba(0,0,0,0.20)',
            color: onGradient,
          }}
          aria-pressed={tts.speaking}
          aria-label={tts.speaking ? 'Stop reading aloud' : 'Read this letter aloud'}
        >
          {tts.speaking ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden />
              Stop
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" aria-hidden />
              Read aloud
            </>
          )}
        </button>
      ) : null}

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

      {/* Subtle pulse while reading */}
      <AnimatePresence>
        {tts.speaking ? (
          <motion.div
            className="mt-4 flex items-center gap-2 text-xs"
            style={{ color: onGradientMuted }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ background: theme.accent }}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              aria-hidden
            />
            Reading…
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  )
}
