'use client'

/**
 * Voice note slide.
 *
 * Custom audio player UI (NOT the default `<audio controls>`). We use a hidden
 * native `<audio>` element for playback and render our own:
 *  - big play/pause button (lucide Play/Pause)
 *  - a faked waveform: 40 bars in a flex row with heights derived from a
 *    deterministic PRNG seeded by `slide.id` so they are stable across renders
 *  - current time / duration
 *  - optional transcript in a scrollable block
 *
 * Tap target for the play button is 56px (>=44px). The waveform doubles as a
 * seek bar — click to scrub, arrow keys to nudge.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import type { SlideContent } from '@/lib/validators/slides'
import type { SlideComponentProps } from './index'

const BAR_COUNT = 40

/** Mulberry32 — small, fast, deterministic PRNG. */
function mulberry32(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** FNV-1a hash a string into a 32-bit unsigned int. */
function hashString(s: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function VoiceNoteSlide({ slide, theme }: SlideComponentProps) {
  const content = slide.content as SlideContent<'voiceNote'>
  const audio = slide.media.find((m) => m.type === 'audio')

  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)

  // Deterministic waveform heights seeded by slide.id.
  const bars = useMemo(() => {
    const seed = hashString(slide.id || 'voice')
    const rng = mulberry32(seed)
    return Array.from({ length: BAR_COUNT }, (_, i) => {
      const base = 0.35 + 0.5 * Math.abs(Math.sin(i * 0.7))
      const jitter = rng() * 0.55
      return Math.min(1, base * 0.55 + jitter * 0.55)
    })
  }, [slide.id])

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    const onTime = () => setCurrent(el.currentTime)
    const onLoaded = () => setDuration(el.duration || 0)
    const onEnd = () => {
      setIsPlaying(false)
      setCurrent(0)
    }
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    el.addEventListener('timeupdate', onTime)
    el.addEventListener('loadedmetadata', onLoaded)
    el.addEventListener('durationchange', onLoaded)
    el.addEventListener('ended', onEnd)
    el.addEventListener('play', onPlay)
    el.addEventListener('pause', onPause)
    return () => {
      el.removeEventListener('timeupdate', onTime)
      el.removeEventListener('loadedmetadata', onLoaded)
      el.removeEventListener('durationchange', onLoaded)
      el.removeEventListener('ended', onEnd)
      el.removeEventListener('play', onPlay)
      el.removeEventListener('pause', onPause)
    }
  }, [])

  const togglePlay = () => {
    const el = audioRef.current
    if (!el) return
    if (isPlaying) {
      el.pause()
    } else {
      void el.play().catch(() => {
        // Autoplay rejection — leave paused.
      })
    }
  }

  const seekToFraction = (fraction: number) => {
    const el = audioRef.current
    if (!el || !Number.isFinite(el.duration) || el.duration === 0) return
    const clamped = Math.max(0, Math.min(1, fraction))
    el.currentTime = clamped * el.duration
    setCurrent(el.currentTime)
  }

  const progress = duration > 0 ? current / duration : 0

  const onWaveKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      seekToFraction(progress + 0.05)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      seekToFraction(progress - 0.05)
    }
  }

  const onWaveClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const fraction = (e.clientX - rect.left) / rect.width
    seekToFraction(fraction)
  }

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  return (
    <section
      className="w-full h-full overflow-y-auto scroll-none flex flex-col items-center justify-center gap-6 px-6 py-10 sm:px-10"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Voice note slide"
    >
      <div className="w-full max-w-xl flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={togglePlay}
            disabled={!audio}
            aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
            className="grid place-items-center rounded-full transition-transform active:scale-95 disabled:opacity-60"
            style={{
              width: 56,
              height: 56,
              minWidth: 56,
              minHeight: 56,
              background: theme.accent,
              color: '#FFFFFF',
            }}
          >
            {isPlaying ? <Pause size={22} /> : <Play size={22} className="ml-0.5" />}
          </button>
          <div className="flex-1 min-w-0">
            <p
              className="text-xs uppercase tracking-[0.2em] font-medium"
              style={{ color: onGradientMuted }}
            >
              Voice note
            </p>
            <p className="font-display text-xl font-medium truncate">
              {content.caption || 'A message for you'}
            </p>
          </div>
        </div>

        {/* Waveform — doubles as a seek bar */}
        <div
          role="slider"
          aria-label="Seek voice note"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          tabIndex={0}
          onClick={onWaveClick}
          onKeyDown={onWaveKeyDown}
          className="flex items-end gap-[3px] h-16 touch-none cursor-pointer rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ outlineColor: theme.accent }}
        >
          {bars.map((h, i) => {
            const barFraction = i / BAR_COUNT
            const played = barFraction <= progress
            return (
              <div
                key={i}
                className="flex-1 rounded-full transition-colors"
                style={{
                  height: `${Math.max(8, h * 100)}%`,
                  background: played
                    ? theme.accent
                    : theme.onGradientText
                      ? `${theme.onGradientText}55`
                      : 'rgba(255,255,255,0.32)',
                }}
              />
            )
          })}
        </div>

        <div
          className="flex justify-between text-xs tabular-nums"
          style={{ color: onGradientMuted }}
        >
          <span>{formatTime(current)}</span>
          <span>{formatTime(duration)}</span>
        </div>

        {content.transcript ? (
          <div
            className="max-h-40 overflow-y-auto scroll-thin rounded-2xl p-4 text-sm leading-relaxed"
            style={{
              background: 'rgba(0,0,0,0.18)',
              color: onGradientMuted,
            }}
          >
            <p className="whitespace-pre-wrap">{content.transcript}</p>
          </div>
        ) : null}

        {audio ? (
          <audio
            ref={audioRef}
            src={audio.url}
            preload="metadata"
            className="hidden"
          />
        ) : null}
      </div>
    </section>
  )
}
