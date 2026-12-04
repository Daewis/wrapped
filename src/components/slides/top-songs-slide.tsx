'use client'

/**
 * Top songs slide.
 *
 * Renders `content.songs` as an ordered list. Each row: rank, title (bold),
 * artist (muted), and an optional "Play on Spotify/YouTube" link button when
 * `embedUrl` is set. Lucide `Music` icon next to the title.
 */

import { motion, useReducedMotion } from 'framer-motion'
import { ExternalLink, Music } from 'lucide-react'
import type { SlideContent } from '@/lib/validators/slides'
import type { SlideComponentProps } from './index'

function providerLabel(url: string): string {
  if (url.includes('spotify.com')) return 'Play on Spotify'
  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'Play on YouTube'
  if (url.includes('apple.com')) return 'Play on Apple Music'
  return 'Play'
}

export function TopSongsSlide({ slide, theme }: SlideComponentProps) {
  const reduceMotion = useReducedMotion()
  const content = slide.content as SlideContent<'topSongs'>
  const songs = content.songs ?? []

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  return (
    <section
      className="w-full h-full overflow-y-auto scroll-none flex flex-col items-center justify-center gap-6 px-5 py-10 sm:px-10"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Top songs slide"
    >
      <h2 className="text-headline text-center">The soundtrack.</h2>
      <ul className="w-full max-w-2xl flex flex-col gap-3">
        {songs.map((song, i) => (
          <motion.li
            key={`${song.title}-${i}`}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.06, ease: 'easeOut' }}
            className="flex items-center gap-3 sm:gap-4 rounded-2xl px-3 sm:px-4 py-3"
            style={{ background: 'rgba(0,0,0,0.18)' }}
          >
            <span
              className="grid place-items-center font-display text-2xl font-bold tabular-nums"
              style={{ color: theme.accent, minWidth: 28 }}
              aria-hidden
            >
              {i + 1}
            </span>
            <Music size={18} className="opacity-70 shrink-0" aria-hidden />
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{song.title}</p>
              <p className="text-sm truncate" style={{ color: onGradientMuted }}>
                {song.artist}
              </p>
            </div>
            {song.embedUrl ? (
              <a
                href={song.embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-colors min-h-[44px]"
                style={{
                  background: 'rgba(255,255,255,0.18)',
                  color: onGradient,
                }}
              >
                <ExternalLink size={14} aria-hidden />
                <span className="hidden sm:inline">
                  {providerLabel(song.embedUrl)}
                </span>
                <span className="sm:hidden">Play</span>
              </a>
            ) : null}
          </motion.li>
        ))}
      </ul>
    </section>
  )
}
