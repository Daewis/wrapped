import type { Slide } from '@prisma/client'

/**
 * SQLite stores `contentJson` and `mediaJson` as TEXT. The API exposes them
 * as parsed objects so the client never sees the string form. Mongo (Phase
 * production swap) can use native Json fields with no logic change here.
 */
export type SlideDTO = {
  id: string
  wrappedId: string
  order: number
  type: string
  content: unknown
  media: unknown[]
  musicUrl: string | null
  animation: string | null
  durationMs: number | null
  createdAt: Date
  updatedAt: Date
}

export function toSlideDTO(s: Slide): SlideDTO {
  return {
    id: s.id,
    wrappedId: s.wrappedId,
    order: s.order,
    type: s.type,
    content: safeParse(s.contentJson, {}),
    media: safeParse(s.mediaJson, []),
    musicUrl: s.musicUrl,
    animation: s.animation,
    durationMs: s.durationMs,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  }
}

export type WrappedDTO = {
  id: string
  ownerId: string
  title: string
  occasion: string
  templateId: string
  theme: unknown
  status: string
  unlockAt: Date | null
  unlockedAt: Date | null
  visibility: string
  shareSlug: string
  hasPassword: boolean
  allowContributions: boolean
  inviteToken: string | null
  coverMediaUrl: string | null
  backgroundMusicUrl: string | null
  scheduledSendAt: Date | null
  scheduledSendTo: string | null
  createdAt: Date
  updatedAt: Date
  slides?: SlideDTO[]
}

export function toWrappedDTO<W extends { slides?: Slide[] } | Record<string, never>>(
  w: any,
  includeSlides = false,
): WrappedDTO {
  return {
    id: w.id,
    ownerId: w.ownerId,
    title: w.title,
    occasion: w.occasion,
    templateId: w.templateId,
    theme: safeParse(w.themeJson, null),
    status: w.status,
    unlockAt: w.unlockAt,
    unlockedAt: w.unlockedAt,
    visibility: w.visibility,
    shareSlug: w.shareSlug,
    hasPassword: Boolean(w.passwordHash),
    allowContributions: w.allowContributions,
    inviteToken: w.inviteToken,
    coverMediaUrl: w.coverMediaUrl,
    backgroundMusicUrl: w.backgroundMusicUrl,
    scheduledSendAt: w.scheduledSendAt,
    scheduledSendTo: w.scheduledSendTo,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
    ...(includeSlides && w.slides
      ? { slides: (w.slides as Slide[]).map(toSlideDTO) }
      : {}),
  }
}

function safeParse<T>(s: string | null | undefined, fallback: T): T {
  if (!s) return fallback
  try {
    return JSON.parse(s) as T
  } catch {
    return fallback
  }
}

/** Serialise content/media for storage in TEXT columns. */
export function encodeJson(value: unknown): string {
  return JSON.stringify(value ?? null)
}
