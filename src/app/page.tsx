'use client'

import Link from 'next/link'
import * as React from 'react'
import { motion, useReducedMotion, useScroll, useTransform, useSpring } from 'framer-motion'
import {
  ArrowRight,
  Sparkles,
  Gift,
  Clock,
  Users,
  Heart,
  ChevronRight,
} from 'lucide-react'
import { Logo } from '@/components/common/logo'
import { ThemeToggle } from '@/components/common/theme-toggle'
import { AmbientParticles } from '@/components/common/ambient-particles'
import { copy } from '@/lib/copy'
import { templateList } from '@/templates'

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

export default function Landing() {
  const reduce = useReducedMotion()
  // When the user prefers reduced motion, skip the entrance animations
  // but still render the content (motion respects `reduce` automatically
  // for transforms, but we also short-circuit delays).
  const anim = reduce ? { hidden: { opacity: 1 }, visible: { opacity: 1 } } : fadeUp

  // Hero parallax — moves the gradient blobs + particles subtly with scroll.
  const { scrollY } = useScroll()
  const rawY = useTransform(scrollY, [0, 600], [0, reduce ? 0 : 120])
  const blobY = useSpring(rawY, { stiffness: 80, damping: 20 })
  const heroTextY = useTransform(scrollY, [0, 600], [0, reduce ? 0 : -30])

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* ─── Top bar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-glass border-b border-border/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Logo size={26} />
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/login"
              className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-gradient text-white text-sm font-medium hover:opacity-90 transition"
            >
              Start free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <ThemeToggle className="ml-1" />
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* ─── Hero ──────────────────────────────────────────────── */}
        <section className="relative overflow-hidden">
          {/* Ambient gradient blobs — parallax on scroll */}
          <motion.div
            aria-hidden
            style={{ y: blobY }}
            className="pointer-events-none absolute inset-0 opacity-60"
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(60% 50% at 20% 10%, rgba(124,92,255,0.25), transparent 60%), radial-gradient(50% 50% at 90% 30%, rgba(255,92,138,0.20), transparent 60%), radial-gradient(40% 40% at 50% 100%, rgba(255,200,87,0.12), transparent 60%)',
              }}
            />
          </motion.div>
          {/* Drifting particles — "stars" feel for the year-in-review hero */}
          <AmbientParticles occasion="stars" className="opacity-70" />
          <motion.div
            style={{ y: heroTextY }}
            className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-20 sm:pt-24 sm:pb-32"
          >
            <motion.p
              custom={0}
              variants={anim}
              initial="hidden"
              animate="visible"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/60 px-3 py-1 text-xs sm:text-sm text-muted-foreground"
            >
              <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
              {copy.landing.hero.eyebrow}
            </motion.p>

            <motion.h1
              custom={1}
              variants={anim}
              initial="hidden"
              animate="visible"
              className="mt-6 text-display tracking-tight"
            >
              Turn your year
              <br />
              into a{' '}
              <span className="text-brand-gradient">story</span>.
            </motion.h1>

            <motion.p
              custom={2}
              variants={anim}
              initial="hidden"
              animate="visible"
              className="mt-6 max-w-xl text-lead"
            >
              {copy.landing.hero.subtitle}
            </motion.p>

            <motion.div
              custom={3}
              variants={anim}
              initial="hidden"
              animate="visible"
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-brand-gradient px-6 py-3 text-base font-medium text-white shadow-lg shadow-brand/20 hover:opacity-90 transition"
              >
                <Gift className="h-4 w-4" />
                {copy.landing.hero.ctaPrimary}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/w/demo"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-6 py-3 text-base text-foreground hover:bg-surface transition"
              >
                {copy.landing.hero.ctaSecondary}
                <ChevronRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.p
              custom={4}
              variants={anim}
              initial="hidden"
              animate="visible"
              className="mt-5 text-xs sm:text-sm text-muted-foreground"
            >
              {copy.landing.hero.reassurance}
            </motion.p>
          </motion.div>
        </section>

        {/* ─── Occasions ─────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-headline">{copy.landing.occasions.title}</h2>
            <p className="mt-3 text-lead">{copy.landing.occasions.subtitle}</p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {templateList
              .filter((t) => t.id !== 'custom')
              .map((t, i) => (
                <motion.div
                  key={t.id}
                  custom={i}
                  variants={anim}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: '-60px' }}
                >
                  <Link
                    href="/register"
                    className="group relative block h-full overflow-hidden rounded-2xl border border-border bg-surface/40 p-6 transition hover:border-brand/40 hover:bg-surface"
                  >
                    {/* Theme gradient preview — fades in on hover */}
                    <div
                      aria-hidden
                      className="absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity duration-500"
                      style={{ background: t.theme.gradient }}
                    />
                    <div className="relative flex items-start justify-between">
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl"
                        style={{ background: t.theme.gradient, color: t.theme.onGradientText ?? '#fff' }}
                      >
                        {t.emoji}
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition" />
                    </div>
                    <h3 className="relative mt-5 text-title">{t.name}</h3>
                    <p className="relative mt-1 text-sm text-muted-foreground">{t.blurb}</p>
                  </Link>
                </motion.div>
              ))}
          </div>

          {/* Custom card — wider, separate row */}
          <motion.div
            custom={6}
            variants={anim}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-6"
          >
            <Link
              href="/register"
              className="group relative block overflow-hidden rounded-2xl border border-dashed border-border bg-surface/30 p-6 sm:p-8 transition hover:border-brand/40 hover:bg-surface/60"
            >
              <div className="flex items-center gap-5">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-3xl"
                  style={{
                    background: 'linear-gradient(135deg, var(--surface-2), var(--surface))',
                    border: '1px solid var(--border)',
                  }}
                >
                  🎨
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-title">{copy.landing.occasions.items[6]?.name ?? 'Custom'}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{copy.create.customBlurb}</p>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition shrink-0" />
              </div>
            </Link>
          </motion.div>
        </section>

        {/* ─── Time capsule ──────────────────────────────────────── */}
        <section className="border-y border-border bg-surface/30">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-brand-accent-2" />
                Time capsule
              </div>
              <h2 className="mt-5 text-headline">{copy.landing.capsule.title}</h2>
              <p className="mt-4 text-lead">{copy.landing.capsule.subtitle}</p>
              <Link
                href="/register"
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-brand-accent hover:gap-3 transition-all"
              >
                {copy.landing.capsule.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Mock countdown card — purely decorative */}
            <div className="relative">
              <div
                className="relative overflow-hidden rounded-2xl border border-border bg-surface p-8 shadow-2xl shadow-black/40"
                style={{ backgroundImage: 'linear-gradient(135deg, #0E2A47 0%, #C9A227 120%)' }}
              >
                <div className="text-xs uppercase tracking-widest text-white/70">
                  Unlocks in
                </div>
                <div className="mt-4 grid grid-cols-4 gap-3 text-white">
                  {[
                    { v: '12', l: 'days' },
                    { v: '04', l: 'hours' },
                    { v: '37', l: 'min' },
                    { v: '52', l: 'sec' },
                  ].map((s) => (
                    <div key={s.l}>
                      <div
                        className="font-display font-bold tabular-nums leading-none"
                        style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)' }}
                      >
                        {s.v}
                      </div>
                      <div className="mt-1 text-xs text-white/70">{s.l}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 text-lg font-display text-white/95">
                  Something beautiful is on the way.
                </div>
              </div>
              {/* Soft glow under the card */}
              <div
                aria-hidden
                className="absolute -inset-4 -z-10 opacity-40 blur-2xl"
                style={{ background: 'linear-gradient(135deg, #0E2A47, #C9A227)' }}
              />
            </div>
          </div>
        </section>

        {/* ─── Collaborate ───────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Mock invite card — purely decorative */}
            <div className="order-2 lg:order-1 relative">
              <div className="rounded-2xl border border-border bg-surface p-6 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {['🧑', '👩', '🧓', '👦'].map((e, i) => (
                      <div
                        key={i}
                        className="h-9 w-9 rounded-full border-2 border-surface bg-surface-2 flex items-center justify-center text-base"
                      >
                        {e}
                      </div>
                    ))}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    4 people added to this wrapped
                  </div>
                </div>
                <div className="mt-5 space-y-2">
                  {[
                    { name: 'Aunty Ife', msg: 'So proud of you, always.' },
                    { name: 'Tunde', msg: 'Remember Lagos in March? 😂' },
                    { name: 'Grandma', msg: 'My love, you grew up so fast.' },
                  ].map((c) => (
                    <div
                      key={c.name}
                      className="rounded-xl border border-border bg-surface-2/60 p-3"
                    >
                      <div className="text-xs font-medium text-brand-accent">{c.name}</div>
                      <div className="mt-0.5 text-sm">{c.msg}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5 text-brand" />
                Collaborative
              </div>
              <h2 className="mt-5 text-headline">{copy.landing.collaborate.title}</h2>
              <p className="mt-4 text-lead">{copy.landing.collaborate.subtitle}</p>
              <Link
                href="/register"
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-brand hover:gap-3 transition-all"
              >
                {copy.landing.collaborate.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* ─── CTA ───────────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-24">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-brand-gradient p-10 sm:p-16 text-center">
            <div
              aria-hidden
              className="absolute inset-0 opacity-30 mix-blend-overlay"
              style={{
                background:
                  'radial-gradient(40% 60% at 20% 20%, white, transparent), radial-gradient(40% 60% at 80% 80%, white, transparent)',
              }}
            />
            <h2 className="relative text-headline text-white">
              Make someone feel something
              <br />
              in under 60 seconds.
            </h2>
            <p className="relative mt-4 text-white/80 max-w-md mx-auto">
              Free to start. No credit card. Takes about five minutes.
            </p>
            <Link
              href="/register"
              className="relative mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-base font-medium text-brand hover:bg-white/95 transition"
            >
              <Heart className="h-4 w-4" />
              {copy.landing.hero.ctaPrimary}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* ─── Footer ───────────────────────────────────────────────── */}
      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size={22} />
            <span className="text-sm text-muted-foreground">{copy.landing.footer.tagline}</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <Link href="/login" className="hover:text-foreground transition">Sign in</Link>
            <Link href="/register" className="hover:text-foreground transition">Start free</Link>
            <span className="hidden sm:inline">{copy.landing.footer.privacy}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
