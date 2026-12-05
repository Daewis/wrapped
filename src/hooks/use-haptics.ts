'use client'

/**
 * useHaptics — light wrapper around navigator.vibrate.
 *
 * Returns a `haptic(pattern)` function that no-ops gracefully on:
 *   - browsers without vibration support (iOS Safari, desktop)
 *   - users with prefers-reduced-motion (we treat haptics as motion)
 *
 * Pattern presets match common iOS haptic intents so the feel is consistent
 * across platforms that do support vibration.
 */

type Pattern = 'tap' | 'soft' | 'success' | 'reveal' | 'warn'

const PATTERNS: Record<Pattern, number | number[]> = {
  tap: 8,                 // tiny tick on slide advance
  soft: 12,               // slightly heavier for selection
  success: [10, 30, 20],  // double-tap on save
  reveal: [20, 60, 40, 60, 80],  // long flourish on unwrapping
  warn: [40, 40, 40],     // triple buzz on error
}

export function useHaptics() {
  return (pattern: Pattern = 'tap') => {
    if (typeof navigator === 'undefined') return
    if (typeof navigator.vibrate !== 'function') return
    // Respect reduced-motion users — haptics count as motion.
    if (typeof window !== 'undefined') {
      const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
      if (mql.matches) return
    }
    try {
      navigator.vibrate(PATTERNS[pattern])
    } catch {
      // Some browsers throw on certain patterns — ignore.
    }
  }
}
