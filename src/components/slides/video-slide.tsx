'use client'

/**
 * Video slide.
 *
 * Renders the first video media item with native controls, a poster frame
 * (from the first image media if present), `playsInline`, and a muted caption
 * below. Designed mobile-first — the player fills the slide width up to a
 * comfortable max on desktop.
 */

import type { SlideContent } from '@/lib/validators/slides'
import type { SlideComponentProps } from './index'

export function VideoSlide({ slide, theme }: SlideComponentProps) {
  const content = slide.content as SlideContent<'video'>
  const video = slide.media.find((m) => m.type === 'video')
  const poster = slide.media.find((m) => m.type === 'image')

  const onGradient = theme.onGradientText ?? '#FFFFFF'
  const onGradientMuted = theme.onGradientText
    ? `${theme.onGradientText}CC`
    : 'rgba(255,255,255,0.85)'

  return (
    <section
      className="w-full h-full overflow-y-auto scroll-none flex flex-col items-center justify-center gap-4 px-4 py-8 sm:px-8"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Video slide"
    >
      <div className="w-full max-w-3xl flex flex-col gap-4">
        {video ? (
          <video
            src={video.url}
            poster={poster?.url}
            controls
            playsInline
            preload="metadata"
            className="w-full rounded-2xl bg-black"
          />
        ) : (
          <div
            className="aspect-video w-full rounded-2xl flex items-center justify-center text-sm"
            style={{ background: 'rgba(0,0,0,0.18)', color: onGradientMuted }}
          >
            Add a video to fill this slide.
          </div>
        )}

        {content.caption ? (
          <p
            className="text-center text-sm"
            style={{ color: onGradientMuted }}
          >
            {content.caption}
          </p>
        ) : null}
      </div>
    </section>
  )
}
