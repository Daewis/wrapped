'use client'

import * as React from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useHaptics } from '@/hooks/use-haptics'
import type { OccasionTheme } from '@/templates'

/**
 * UnwrappingOverlay — the signature reveal moment.
 *
 * When a recipient taps "Start" on a wrapped, this overlay plays a ~2.2s
 * gift-box opening animation before the StoryViewer mounts:
 *
 *   Phase 1 (0–800ms): a gift box drops in from above with a soft bounce.
 *   Phase 2 (800–1400ms): the ribbon unties (two halves slide apart).
 *   Phase 3 (1400–2200ms): the lid lifts, a glow bursts out, the box
 *     dissolves and the overlay fades to reveal the first slide.
 *
 * Haptics fire on the box landing and on the lid lift for mobile users.
 *
 * Respects prefers-reduced-motion: the overlay fades in/out instantly with
 * no animation, then disappears.
 *
 * Props:
 *   - active: boolean — when true, the overlay is shown
 *   - theme: the wrapped's theme (used for the box + glow colors)
 *   - onDone: () => void — called when the animation finishes
 */

const DURATION_MS = 2200

export function UnwrappingOverlay({
  active,
  theme,
  onDone,
}: {
  active: boolean
  theme: OccasionTheme
  onDone: () => void
}) {
  const reduceMotion = useReducedMotion()
  const haptic = useHaptics()

  React.useEffect(() => {
    if (!active) return
    if (reduceMotion) {
      // Skip the animation but still call onDone after a tiny delay so the
      // parent can unmount this overlay cleanly.
      const t = setTimeout(onDone, 100)
      return () => clearTimeout(t)
    }
    haptic('soft')
    const t1 = setTimeout(() => haptic('reveal'), 800)
    const t2 = setTimeout(() => haptic('success'), 1400)
    const tDone = setTimeout(onDone, DURATION_MS)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(tDone)
    }
  }, [active, reduceMotion, haptic, onDone])

  const accent = theme.accent
  const accent2 = theme.accent2
  const gradient = theme.gradient
  const onGradient = theme.onGradientText ?? '#FFFFFF'

  return (
    <AnimatePresence>
      {active && !reduceMotion ? (
        <motion.div
          key="unwrap"
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden"
          style={{ background: 'radial-gradient(circle at center, #0B0B14 0%, #000 100%)' }}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          role="status"
          aria-live="polite"
          aria-label="Unwrapping"
        >
          {/* Glow burst — appears behind the box on lid lift */}
          <motion.div
            className="absolute rounded-full"
            style={{
              width: '70vmin',
              height: '70vmin',
              background: `radial-gradient(circle, ${accent}88 0%, ${accent2}44 40%, transparent 70%)`,
              filter: 'blur(20px)',
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{
              scale: [0, 0, 1.4, 2],
              opacity: [0, 0, 0.9, 0],
            }}
            transition={{
              duration: 1.4,
              times: [0, 0.4, 0.7, 1],
              delay: 1.0,
              ease: 'easeOut',
            }}
          />

          {/* Gift box assembly */}
          <div className="relative" style={{ width: 'min(60vmin, 280px)', height: 'min(60vmin, 280px)' }}>
            {/* Box base (drops in first) */}
            <motion.div
              className="absolute inset-0"
              initial={{ y: '-120%', opacity: 0 }}
              animate={{ y: [null, '0%', '0%', '0%'] }}
              transition={{
                duration: 1.6,
                times: [0, 0.4, 0.6, 1],
                ease: ['easeIn', 'easeOut', 'easeInOut'],
              }}
            >
              {/* Lid — lifts at 1.4s */}
              <motion.div
                className="absolute left-0 right-0 top-0 h-1/3 rounded-t-xl"
                style={{
                  background: gradient,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                  border: `2px solid ${accent}`,
                }}
                animate={{
                  y: [0, 0, '-30%', '-180%'],
                  rotate: [0, 0, -5, -15],
                  opacity: [1, 1, 1, 0],
                }}
                transition={{
                  duration: 1.6,
                  times: [0, 0.55, 0.7, 1],
                  ease: 'easeOut',
                }}
              >
                {/* Ribbon horizontal on lid */}
                <div
                  className="absolute left-1/2 top-0 h-full w-1/5 -translate-x-1/2"
                  style={{ background: onGradient, opacity: 0.85 }}
                />
              </motion.div>

              {/* Box body */}
              <motion.div
                className="absolute left-0 right-0 bottom-0 top-1/3 rounded-b-xl"
                style={{
                  background: gradient,
                  border: `2px solid ${accent}`,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                }}
                animate={{
                  scale: [1, 1, 0.96, 1.1, 0],
                  opacity: [1, 1, 1, 1, 0],
                }}
                transition={{
                  duration: 1.6,
                  times: [0, 0.55, 0.7, 0.85, 1],
                  ease: 'easeOut',
                }}
              >
                {/* Ribbon vertical on body */}
                <div
                  className="absolute left-1/2 top-0 h-full w-1/5 -translate-x-1/2"
                  style={{ background: onGradient, opacity: 0.85 }}
                />
                {/* Ribbon horizontal on body */}
                <div
                  className="absolute left-0 right-0 top-1/2 h-1/6 -translate-y-1/2"
                  style={{ background: onGradient, opacity: 0.85 }}
                />
              </motion.div>

              {/* Ribbon bow on top — unties at 0.8s */}
              <motion.div
                className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2"
                style={{ width: '40%', height: '20%' }}
                animate={{
                  y: [0, 0, '-100%'],
                  opacity: [1, 1, 0],
                  rotate: [0, 0, 20],
                }}
                transition={{
                  duration: 1.6,
                  times: [0, 0.4, 0.6],
                  ease: 'easeOut',
                }}
              >
                <div className="relative h-full w-full">
                  <div
                    className="absolute left-0 top-1/2 h-1/2 w-1/2 -translate-y-1/2 rounded-full"
                    style={{ background: accent, transform: 'translateY(-50%) skewY(-15deg)' }}
                  />
                  <div
                    className="absolute right-0 top-1/2 h-1/2 w-1/2 -translate-y-1/2 rounded-full"
                    style={{ background: accent, transform: 'translateY(-50%) skewY(15deg)' }}
                  />
                </div>
              </motion.div>
            </motion.div>
          </div>

          {/* Caption */}
          <motion.p
            className="absolute bottom-12 left-0 right-0 text-center text-sm font-display tracking-wide"
            style={{ color: onGradient, opacity: 0.8 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.8, 0.8, 0] }}
            transition={{ duration: 1.6, times: [0, 0.3, 0.7, 1] }}
          >
            Unwrapping…
          </motion.p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
