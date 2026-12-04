'use client'

/**
 * StoryViewer — Phase 1 viewer shell.
 *
 * Full-screen story-style player. Behaviour:
 *  - Renders the current slide via `<SlideRenderer>`.
 *  - Tap zones: left third = previous, right two-thirds = next.
 *    Implemented as a single root click handler with target-zone detection
 *    so the slide's own interactive elements (play buttons, links, video
 *    controls) still receive clicks — a static overlay would block them.
 *  - Top progress bar: one segment per slide. The current segment animates
 *    from 0→100% over `slide.durationMs ?? 6000ms`; completed segments are
 *    full; future segments are empty. Theme accent colour.
 *  - Keyboard: ArrowRight/Space = next, ArrowLeft = prev, Escape = onClose.
 *  - Auto-advance: a `requestAnimationFrame` loop drives the progress bar
 *    and advances to the next slide (or calls `onClose` at the end).
 *  - Pause on hold: pointerdown starts a 200ms timer; if it fires, playback
 *    pauses. pointerup/leave cancels the timer. If a hold-pause triggered,
 *    the subsequent click is suppressed (no accidental advance).
 *  - Reduced motion: skip auto-advance and slide-transition animations;
 *    navigation still works via taps and keyboard.
 *  - `AnimatePresence` for slide transitions (opacity + subtle scale).
 *  - Hint strings from `copy.viewer.{tap,hold,swipeDown}` fade out after 3s.
 *  - Swipe-down to exit (the third hint) — basic implementation via pointer
 *    Y-delta.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'framer-motion'
import { X } from 'lucide-react'
import { copy } from '@/lib/copy'
import { SlideRenderer, type Slide } from '@/components/slides'
import { useHaptics } from '@/hooks/use-haptics'
import { useSlideTransition } from '@/lib/slide-transitions'
import { AmbientSound, type Soundscape } from './ambient-sound'
import { WatchTogetherPanel } from './watch-together-panel'
import { WatchTogetherProvider } from './watch-together-provider'
import type { OccasionTheme } from '@/templates'

const DEFAULT_DURATION_MS = 6000
const HOLD_PAUSE_DELAY_MS = 200
const HINT_VISIBLE_MS = 3000
const SWIPE_DOWN_THRESHOLD_PX = 90

export type StoryViewerProps = {
  slides: Slide[]
  theme: OccasionTheme
  onClose?: () => void
  /** Share slug — when present, the watch-together panel is shown. */
  slug?: string
  /** Ambient soundscape type. Omit to hide the ambient sound toggle. */
  soundscape?: Soundscape
}

// Map occasion → soundscape (used by callers that pass an occasion string).
const OCCASION_SOUNSCAPE: Record<string, Soundscape> = {
  year: 'pad',
  christmas: 'bells',
  newYear: 'shimmer',
  birthday: 'marimba',
  anniversary: 'pad',
  graduation: 'horn',
  custom: 'pad',
}

export function soundscapeForOccasion(occasion: string): Soundscape {
  return OCCASION_SOUNSCAPE[occasion] ?? 'pad'
}

export function StoryViewer({ slides, theme, onClose, slug, soundscape }: StoryViewerProps) {
  const reduceMotion = useReducedMotion()
  const haptic = useHaptics()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showHints, setShowHints] = useState(true)
  const [prevIndex, setPrevIndex] = useState(index)

  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const holdTriggeredRef = useRef(false)
  const pointerDownYRef = useRef<number | null>(null)
  const elapsedRef = useRef(0)
  const rafRef = useRef<number | null>(null)

  const current = slides[index]
  const duration = current?.durationMs ?? DEFAULT_DURATION_MS
  const isLast = index === slides.length - 1
  const slideVariants = useSlideTransition(current?.type ?? 'intro')

  const goNext = useCallback(() => {
    setIndex((i) => {
      if (i >= slides.length - 1) {
        haptic('soft')
        onClose?.()
        return i
      }
      haptic('tap')
      return i + 1
    })
  }, [slides.length, onClose, haptic])

  const goPrev = useCallback(() => {
    haptic('tap')
    setIndex((i) => Math.max(0, i - 1))
  }, [haptic])

  // Reset progress + paused when the slide changes. We use React's
  // "adjust state during render" pattern (setState during render is allowed
  // and React handles it without committing the in-progress render).
  // Ref mutations happen in the effect below — refs cannot be touched
  // during render per the `react-hooks/refs` rule.
  if (prevIndex !== index) {
    setPrevIndex(index)
    setProgress(0)
    setPaused(false)
  }

  // Reset the elapsed-time ref on slide change. Refs may be mutated in effects.
  useEffect(() => {
    elapsedRef.current = 0
  }, [index])

  // Auto-advance + progress bar via RAF. Pauses cleanly when `paused` flips.
  useEffect(() => {
    if (reduceMotion) return
    if (paused) return
    if (!current) return

    let last = performance.now()
    const tick = (now: number) => {
      const dt = now - last
      last = now
      elapsedRef.current += dt
      const p = Math.min(1, elapsedRef.current / duration)
      setProgress(p)
      if (p >= 1) {
        elapsedRef.current = 0
        goNext()
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [index, paused, reduceMotion, duration, current, goNext])

  // Keyboard navigation.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        goNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goPrev()
      } else if (e.key === 'Escape') {
        onClose?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goNext, goPrev, onClose])

  // Fade hints out after 3s.
  useEffect(() => {
    const t = setTimeout(() => setShowHints(false), HINT_VISIBLE_MS)
    return () => clearTimeout(t)
  }, [])

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  // ---- Pause-on-hold handlers -------------------------------------------
  const onPointerDown = (e: React.PointerEvent) => {
    pointerDownYRef.current = e.clientY
    holdTimerRef.current = setTimeout(() => {
      holdTriggeredRef.current = true
      setPaused(true)
    }, HOLD_PAUSE_DELAY_MS)
  }

  const cancelHold = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
    if (holdTriggeredRef.current) {
      // Defer the resume so the click handler can see holdTriggeredRef=true
      // and suppress the accidental advance.
      setTimeout(() => {
        setPaused(false)
        holdTriggeredRef.current = false
      }, 0)
    } else {
      setPaused(false)
    }
  }

  const onPointerUp = (e: React.PointerEvent) => {
    // Swipe-down to exit.
    if (pointerDownYRef.current !== null) {
      const dy = e.clientY - pointerDownYRef.current
      if (dy > SWIPE_DOWN_THRESHOLD_PX && onClose) {
        if (holdTimerRef.current) {
          clearTimeout(holdTimerRef.current)
          holdTimerRef.current = null
        }
        holdTriggeredRef.current = true // suppress the click that follows
        pointerDownYRef.current = null
        onClose()
        return
      }
    }
    pointerDownYRef.current = null
    cancelHold()
  }

  // ---- Tap zones (root click with target-zone detection) ----------------
  const onClick = (e: React.MouseEvent) => {
    // Let interactive elements inside the slide handle their own clicks.
    const target = e.target as HTMLElement
    if (
      target.closest(
        'button, a, input, textarea, select, [role="slider"], video, [data-no-nav]',
      )
    ) {
      return
    }
    // Suppress the click that follows a hold-pause release.
    if (holdTriggeredRef.current) return

    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    if (x < rect.width / 3) {
      goPrev()
    } else {
      goNext()
    }
  }

  if (!current) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black select-none overflow-hidden"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={cancelHold}
      onClick={onClick}
      role="dialog"
      aria-label="Story viewer"
    >
      {/* Slide — per-type transition variants */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          variants={slideVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="absolute inset-0"
          style={{ perspective: 1200, transformStyle: 'preserve-3d' }}
        >
          <SlideRenderer
            slide={current}
            theme={theme}
            extra={
              current.type === 'outro' && isLast ? { celebrate: true } : undefined
            }
          />
        </motion.div>
      </AnimatePresence>

      {/* Progress bar — one segment per slide */}
      <div
        className="absolute top-0 left-0 right-0 z-20 flex gap-1 px-3 pt-3"
        style={{
          paddingTop: 'calc(0.75rem + env(safe-area-inset-top))',
        }}
      >
        {slides.map((s, i) => {
          const width =
            i < index
              ? '100%'
              : i === index
                ? `${progress * 100}%`
                : '0%'
          return (
            <div
              key={s.id}
              className="h-[3px] flex-1 rounded-full overflow-hidden bg-white/25"
            >
              <div
                className="h-full rounded-full"
                style={{
                  background: theme.accent,
                  width,
                  transition: reduceMotion ? 'none' : 'width 80ms linear',
                }}
              />
            </div>
          )
        })}
      </div>

      {/* Close + ambient sound + watch-together controls (top-right cluster) */}
      <div
        className="absolute right-3 z-30 flex items-center gap-2"
        style={{ top: 'calc(0.75rem + env(safe-area-inset-top))' }}
      >
        {soundscape ? <AmbientSound soundscape={soundscape} /> : null}
        {slug ? (
          <WatchTogetherProvider>
            <WatchTogetherPanel
              slug={slug}
              currentSlide={index}
              onSyncSlide={(i) => setIndex(i)}
            />
          </WatchTogetherProvider>
        ) : null}
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
            style={{ width: 44, height: 44, minWidth: 44, minHeight: 44 }}
          >
            <X size={20} />
          </button>
        ) : null}
      </div>

      {/* Pause indicator */}
      {paused ? (
        <div
          aria-hidden
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
        >
          <div className="rounded-full bg-black/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            Paused
          </div>
        </div>
      ) : null}

      {/* Hints — fade out after 3s */}
      <motion.div
        animate={{ opacity: showHints ? 1 : 0 }}
        transition={{ duration: 0.5 }}
        className="absolute bottom-6 left-0 right-0 z-20 flex justify-center gap-3 text-xs text-white/70 pointer-events-none px-4 text-center"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <span>{copy.viewer.tap}</span>
        <span aria-hidden>·</span>
        <span>{copy.viewer.hold}</span>
        <span aria-hidden>·</span>
        <span>{copy.viewer.swipeDown}</span>
      </motion.div>
    </div>
  )
}
