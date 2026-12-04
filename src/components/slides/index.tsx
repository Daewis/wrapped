'use client'

/**
 * Slide registry + barrel.
 *
 * `<SlideRenderer>` switches on `slide.type` and renders the matching
 * component. Every slide component receives `{ slide, theme }` and may also
 * receive an optional `celebrate` prop (currently consumed by OutroSlide).
 *
 * The slide `content` field is genuinely dynamic per type — components cast it
 * to `SlideContent<'xxx'>` from `@/lib/validators/slides`.
 */

import type { ComponentType } from 'react'
import type { SlideType } from '@/lib/validators/slides'
import type { OccasionTheme } from '@/templates'
import { copy } from '@/lib/copy'

import { IntroSlide } from './intro-slide'
import { PhotoCollageSlide } from './photo-collage-slide'
import { VideoSlide } from './video-slide'
import { VoiceNoteSlide } from './voice-note-slide'
import { StatsSlide } from './stats-slide'
import { TopSongsSlide } from './top-songs-slide'
import { LetterSlide } from './letter-slide'
import { QuoteSlide } from './quote-slide'
import { TimelineSlide } from './timeline-slide'
import { OutroSlide } from './outro-slide'

export type SlideMedia = {
  publicId: string
  url: string
  type: 'image' | 'video' | 'audio'
  width?: number
  height?: number
  altText?: string
}

export type Slide = {
  id: string
  wrappedId: string
  order: number
  type: SlideType
  /**
   * Per-type content. See `slideContentSchemas` in `@/lib/validators/slides`.
   * Cast with `slide.content as SlideContent<'intro'>` inside a slide.
   */
  content: any
  media: SlideMedia[]
  musicUrl: string | null
  animation: string | null
  durationMs: number | null
}

export type SlideProps = {
  slide: Slide
  theme: OccasionTheme
}

/**
 * Optional extra props passed through `SlideRenderer`. Currently only
 * `celebrate` is used (by OutroSlide, when the viewer is on the last slide).
 */
export type ExtraSlideProps = {
  /** Trigger the celebration animation on supported slides (OutroSlide). */
  celebrate?: boolean
}

export type SlideComponentProps = SlideProps & ExtraSlideProps

export type SlideRendererProps = SlideProps & {
  /** Extra props forwarded to the underlying slide component. */
  extra?: ExtraSlideProps
}

/** Friendly labels for each slide type, sourced from the central copy file. */
export const slideTypeLabels: Record<SlideType, string> = {
  intro: copy.editor.add.intro,
  photoCollage: copy.editor.add.photoCollage,
  video: copy.editor.add.video,
  voiceNote: copy.editor.add.voiceNote,
  stats: copy.editor.add.stats,
  topSongs: copy.editor.add.topSongs,
  letter: copy.editor.add.letter,
  quote: copy.editor.add.quote,
  timeline: copy.editor.add.timeline,
  outro: copy.editor.add.outro,
}

const registry: Record<SlideType, ComponentType<SlideComponentProps>> = {
  intro: IntroSlide,
  photoCollage: PhotoCollageSlide,
  video: VideoSlide,
  voiceNote: VoiceNoteSlide,
  stats: StatsSlide,
  topSongs: TopSongsSlide,
  letter: LetterSlide,
  quote: QuoteSlide,
  timeline: TimelineSlide,
  outro: OutroSlide,
}

/**
 * Render the right slide component for `slide.type`. Pass `extra={{ celebrate: true }}`
 * to trigger celebration on supported slides (currently OutroSlide).
 */
export function SlideRenderer({ slide, theme, extra }: SlideRendererProps) {
  const Comp = registry[slide.type]
  if (!Comp) return null
  return <Comp slide={slide} theme={theme} {...extra} />
}

export {
  IntroSlide,
  PhotoCollageSlide,
  VideoSlide,
  VoiceNoteSlide,
  StatsSlide,
  TopSongsSlide,
  LetterSlide,
  QuoteSlide,
  TimelineSlide,
  OutroSlide,
}
