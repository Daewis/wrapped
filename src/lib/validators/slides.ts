import { z } from 'zod'

/**
 * Per-slide-type content validators.
 *
 * Each slide type has its own Zod schema for the `content` field. The API
 * uses these to validate every create/update; the editor uses the same
 * schemas to drive form fields and inline errors.
 */

export const introContentSchema = z.object({
  title: z.string().min(1, 'Add a title').max(120),
  recipient: z.string().max(120).optional().default(''),
  subtitle: z.string().max(200).optional().default(''),
})

export const photoCollageContentSchema = z.object({
  captions: z.array(z.string().max(200)).default([]),
  layout: z.enum(['grid', 'stacked', 'single']).default('grid'),
})

export const videoContentSchema = z.object({
  caption: z.string().max(280).optional().default(''),
})

export const voiceNoteContentSchema = z.object({
  caption: z.string().max(280).optional().default(''),
  transcript: z.string().max(2000).optional().default(''),
})

export const statsContentSchema = z.object({
  stats: z
    .array(
      z.object({
        label: z.string().min(1).max(60),
        value: z.string().min(1).max(20), // strings to allow "12 trips", "∞ hugs"
      }),
    )
    .min(1, 'Add at least one number')
    .max(8, 'Keep it to eight stats or fewer'),
})

export const topSongsContentSchema = z.object({
  songs: z
    .array(
      z.object({
        title: z.string().min(1).max(120),
        artist: z.string().min(1).max(120),
        embedUrl: z.string().url().optional().or(z.literal('')),
      }),
    )
    .min(1, 'Add at least one song')
    .max(10, 'Keep it to ten songs or fewer'),
})

export const letterContentSchema = z.object({
  body: z.string().min(1, 'Write at least a line').max(4000),
  signoff: z.string().max(120).optional().default(''),
})

export const quoteContentSchema = z.object({
  text: z.string().min(1, 'Add the quote').max(400),
  author: z.string().max(120).optional().default(''),
})

export const timelineContentSchema = z.object({
  items: z
    .array(
      z.object({
        date: z.string().min(1).max(40), // "March" or "Aug 14"
        title: z.string().min(1).max(120),
        note: z.string().max(280).optional().default(''),
      }),
    )
    .min(2, 'Add at least two milestones')
    .max(12, 'Keep it to twelve or fewer'),
})

export const outroContentSchema = z.object({
  title: z.string().min(1).max(120),
  message: z.string().max(600).optional().default(''),
  cta: z.string().max(60).optional().default('Make your own wrapped'),
})

export const slideContentSchemas = {
  intro: introContentSchema,
  photoCollage: photoCollageContentSchema,
  video: videoContentSchema,
  voiceNote: voiceNoteContentSchema,
  stats: statsContentSchema,
  topSongs: topSongsContentSchema,
  letter: letterContentSchema,
  quote: quoteContentSchema,
  timeline: timelineContentSchema,
  outro: outroContentSchema,
} as const

export type SlideType = keyof typeof slideContentSchemas
export type SlideContent<T extends SlideType> = z.infer<
  (typeof slideContentSchemas)[T]
>

export const slideTypes = Object.keys(slideContentSchemas) as SlideType[]

export function validateSlideContent(type: string, content: unknown) {
  const schema = slideContentSchemas[type as SlideType]
  if (!schema) {
    return {
      success: false as const,
      error: { formErrors: [`Unknown slide type: ${type}`], fieldErrors: {} },
    }
  }
  const result = schema.safeParse(content)
  if (result.success) return { success: true as const, data: result.data }
  return { success: false as const, error: result.error.flatten() }
}

/** Default empty content for each slide type — used by "Add slide". */
export function defaultContent(type: SlideType): unknown {
  switch (type) {
    case 'intro':
      return { title: 'Your year, wrapped', recipient: '', subtitle: '' }
    case 'photoCollage':
      return { captions: [], layout: 'grid' }
    case 'video':
      return { caption: '' }
    case 'voiceNote':
      return { caption: '', transcript: '' }
    case 'stats':
      return { stats: [{ label: 'Trips taken', value: '5' }] }
    case 'topSongs':
      return { songs: [{ title: '', artist: '', embedUrl: '' }] }
    case 'letter':
      return { body: '', signoff: 'Love,' }
    case 'quote':
      return { text: '', author: '' }
    case 'timeline':
      return { items: [{ date: '', title: '', note: '' }] }
    case 'outro':
      return {
        title: 'The end. Or the beginning.',
        message: 'Make your own wrapped →',
        cta: 'Make your own wrapped',
      }
  }
}
