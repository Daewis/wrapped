import { z } from 'zod'

export const registerSchema = z.object({
  name: z.string().min(1, 'Tell us your name').max(80),
  email: z.string().email('Use a valid email'),
  password: z.string().min(8, 'At least 8 characters').max(128),
})
export type RegisterInput = z.infer<typeof registerSchema>

export const loginSchema = z.object({
  email: z.string().email('Use a valid email'),
  password: z.string().min(1, 'Enter your password'),
})
export type LoginInput = z.infer<typeof loginSchema>

export const createWrappedSchema = z.object({
  title: z.string().min(1, 'Add a title').max(120),
  occasion: z.enum([
    'year',
    'christmas',
    'newYear',
    'birthday',
    'anniversary',
    'graduation',
    'custom',
  ]),
  templateId: z.string().min(1),
})
export type CreateWrappedInput = z.infer<typeof createWrappedSchema>

export const updateWrappedSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  themeJson: z.string().optional(),
  visibility: z.enum(['private', 'link', 'public']).optional(),
  allowContributions: z.boolean().optional(),
  backgroundMusicUrl: z.string().url().nullish().or(z.literal('')).optional(),
  coverMediaUrl: z.string().nullish().or(z.literal('')).optional(),
  coverMediaPublicId: z.string().nullish().or(z.literal('')).optional(),
  password: z.string().min(4).max(128).optional(),
  // Seal action handled by /seal route in Phase 3
})
export type UpdateWrappedInput = z.infer<typeof updateWrappedSchema>

export const createSlideSchema = z.object({
  type: z.enum([
    'intro',
    'photoCollage',
    'video',
    'voiceNote',
    'stats',
    'topSongs',
    'letter',
    'quote',
    'timeline',
    'outro',
  ]),
  content: z.record(z.unknown()),
  media: z
    .array(
      z.object({
        publicId: z.string(),
        url: z.string(),
        type: z.enum(['image', 'video', 'audio']),
        width: z.number().int().positive().optional(),
        height: z.number().int().positive().optional(),
        altText: z.string().max(280).optional(),
      }),
    )
    .default([]),
  musicUrl: z.string().url().nullish().or(z.literal('')).optional(),
  durationMs: z.number().int().positive().max(60_000).optional(),
})
export type CreateSlideInput = z.infer<typeof createSlideSchema>

export const updateSlideSchema = createSlideSchema.partial()
export type UpdateSlideInput = z.infer<typeof updateSlideSchema>

export const reorderSlidesSchema = z.object({
  // slideIds in the desired order
  order: z.array(z.string()).min(1, 'Need at least one slide'),
})

export const signUploadSchema = z.object({
  folder: z.string().regex(/^wrapped\/[a-zA-Z0-9_-]+$/).max(80),
  type: z.enum(['image', 'video', 'audio']),
  sizeBytes: z.number().int().positive(),
})
export type SignUploadInput = z.infer<typeof signUploadSchema>

// Per-type size caps. Cloudinary free tier-friendly.
export const MAX_UPLOAD_BYTES: Record<'image' | 'video' | 'audio', number> = {
  image: 15 * 1024 * 1024, // 15 MB
  video: 50 * 1024 * 1024, // 50 MB
  audio: 10 * 1024 * 1024, // 10 MB
}
