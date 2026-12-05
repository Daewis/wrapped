import type { Transition, Variants } from 'framer-motion'
import type { SlideType } from '@/lib/validators/slides'
import { useReducedMotion } from 'framer-motion'

/**
 * Per-slide-type transition variants.
 *
 * Each slide type gets a distinctive entrance/exit so the viewer feels
 * cinematic rather than uniform:
 *
 *   intro          → scale + fade (cinematic open)
 *   photoCollage   → page-curl effect (3D rotateY + clip)
 *   video          → slide up from bottom
 *   voiceNote      → slide in from left
 *   stats          → blur + fade (data resolving into focus)
 *   topSongs       → slide in from right
 *   letter         → soft dissolve (slow opacity + slight scale-down)
 *   quote          → dissolve (pure opacity, slow)
 *   timeline       → push (new slide pushes old one out — x: 100% → 0)
 *   outro          → scale + fade (mirrors intro, bookending the story)
 *
 * All transitions respect prefers-reduced-motion: when set, the hook returns
 * a no-op variant set (opacity-only, instant).
 */

const EASE = [0.16, 1, 0.3, 1] as const

const cinematic: Variants = {
  initial: { opacity: 0, scale: 1.08 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.7, ease: EASE } },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.4, ease: EASE } },
}

const pageCurl: Variants = {
  initial: { opacity: 0, rotateY: 35, x: 80 },
  animate: {
    opacity: 1,
    rotateY: 0,
    x: 0,
    transition: { duration: 0.6, ease: EASE, opacity: { duration: 0.4 } },
  },
  exit: {
    opacity: 0,
    rotateY: -35,
    x: -80,
    transition: { duration: 0.5, ease: EASE, opacity: { duration: 0.3 } },
  },
}

const slideUp: Variants = {
  initial: { opacity: 0, y: '30%' },
  animate: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
  exit: { opacity: 0, y: '-20%', transition: { duration: 0.4, ease: EASE } },
}

const slideLeft: Variants = {
  initial: { opacity: 0, x: '-25%' },
  animate: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } },
  exit: { opacity: 0, x: '15%', transition: { duration: 0.35, ease: EASE } },
}

const slideRight: Variants = {
  initial: { opacity: 0, x: '25%' },
  animate: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } },
  exit: { opacity: 0, x: '-15%', transition: { duration: 0.35, ease: EASE } },
}

const blurFade: Variants = {
  initial: { opacity: 0, filter: 'blur(12px)' },
  animate: {
    opacity: 1,
    filter: 'blur(0px)',
    transition: { duration: 0.6, ease: EASE },
  },
  exit: {
    opacity: 0,
    filter: 'blur(8px)',
    transition: { duration: 0.35, ease: EASE },
  },
}

const dissolve: Variants = {
  initial: { opacity: 0, scale: 1.02 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.9, ease: 'easeOut' },
  },
  exit: { opacity: 0, scale: 0.99, transition: { duration: 0.6, ease: 'easeIn' } },
}

const push: Variants = {
  initial: { opacity: 0, x: '100%' },
  animate: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } },
  exit: { opacity: 0, x: '-100%', transition: { duration: 0.5, ease: EASE } },
}

const VARIANTS: Record<SlideType, Variants> = {
  intro: cinematic,
  photoCollage: pageCurl,
  video: slideUp,
  voiceNote: slideLeft,
  stats: blurFade,
  topSongs: slideRight,
  letter: dissolve,
  quote: dissolve,
  timeline: push,
  outro: cinematic,
}

/** Reduced-motion fallback: opacity-only, near-instant. */
const reducedVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
}

/**
 * Get the transition variants for a slide type. Respects
 * prefers-reduced-motion automatically (call inside a component).
 */
export function useSlideTransition(type: string): Variants {
  const reduce = useReducedMotion()
  if (reduce) return reducedVariants
  return VARIANTS[type as SlideType] ?? cinematic
}

/** For places that need the variant outside of a hook (rare). */
export function getSlideTransition(type: string, reduced = false): Variants {
  if (reduced) return reducedVariants
  return VARIANTS[type as SlideType] ?? cinematic
}

export const slideTransitionConfig: Transition = { duration: 0.6, ease: EASE }
