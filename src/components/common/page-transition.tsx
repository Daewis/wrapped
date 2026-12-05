'use client'

import * as React from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { usePathname } from 'next/navigation'

/**
 * PageTransition — fades + slides the page body in on route change.
 *
 * Mounted once at the root (inside the providers, wrapping {children}).
 * Listens to pathname changes; on each change, the outgoing page fades out
 * (opacity + small y) and the incoming page fades in with a subtle upward
 * slide. Reduced-motion users get a plain opacity fade.
 *
 * Tap targets and scroll position are preserved — the wrapper does not
 * interfere with routing or layout.
 */

const variants = {
  enter: (reduce: boolean) => ({
    opacity: 0,
    y: reduce ? 0 : 8,
  }),
  center: {
    opacity: 1,
    y: 0,
  },
  exit: (reduce: boolean) => ({
    opacity: 0,
    y: reduce ? 0 : -8,
  }),
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        variants={variants}
        custom={reduceMotion}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="min-h-0"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
