import { v2 as cloudinary } from 'cloudinary'
import { hasCloudinary } from '@/lib/env'
import { MAX_UPLOAD_BYTES, type SignUploadInput } from '@/lib/validators/wrapped'

/**
 * Cloudinary service — signed direct uploads.
 *
 * The browser uploads directly to Cloudinary using the signature returned by
 * `signUpload`. The server never handles file bytes, which keeps the API
 * fast and cheap on bandwidth.
 */

let configured = false
function client() {
  if (!hasCloudinary()) {
    throw new ServiceUnavailableError(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env',
    )
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    })
    configured = true
  }
  return cloudinary
}

export class ServiceUnavailableError extends Error {}

const ALLOWED_MIME: Record<SignUploadInput['type'], string[]> = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
  audio: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 'audio/ogg'],
}

export function assertUploadAllowed(input: SignUploadInput) {
  const max = MAX_UPLOAD_BYTES[input.type]
  if (input.sizeBytes > max) {
    throw new ValidationError(
      `File too large. Max for ${input.type} is ${Math.round(max / 1024 / 1024)} MB.`,
    )
  }
  // Folder is already regex-validated by Zod; double-check format defensively.
  if (!/^wrapped\/[a-zA-Z0-9_-]+$/.test(input.folder)) {
    throw new ValidationError('Invalid upload folder.')
  }
}

export class ValidationError extends Error {}

export type SignedUpload = {
  signature: string
  timestamp: number
  apiKey: string
  cloudName: string
  folder: string
  publicId: string
  uploadUrl: string
}

/**
 * Produce a signed upload payload. The browser POSTs multipart/form-data to
 * `uploadUrl` with these fields plus the file.
 */
export function signUpload(input: SignUploadInput): SignedUpload {
  assertUploadAllowed(input)
  const c = client()
  const timestamp = Math.floor(Date.now() / 1000)
  const publicId = `${input.folder}/${timestamp}-${randomId()}`
  // Eager transformations: optimise images/videos on upload so delivery URLs
  // are cheap. f_auto, q_auto pick format & quality based on the requesting
  // browser.
  const paramsToSign: Record<string, string> = {
    folder: input.folder,
    public_id: publicId,
    timestamp: String(timestamp),
    resource_type: input.type,
  }
  if (input.type === 'image') {
    paramsToSign.eager = 'f_auto,q_auto,w_1600,c_limit'
  } else if (input.type === 'video') {
    paramsToSign.eager = 'f_auto,q_auto,w_720,c_limit'
  }
  const signature = c.utils.api_sign_request(paramsToSign, process.env.CLOUDINARY_API_SECRET!)
  return {
    signature,
    timestamp,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    folder: input.folder,
    publicId,
    uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${input.type}/upload`,
  }
}

/**
 * Build an optimised delivery URL from a Cloudinary publicId.
 * Falls back to the original URL when publicId is missing (e.g. legacy uploads).
 */
export function optimisedUrl(
  publicId: string | null | undefined,
  fallbackUrl: string | null | undefined,
  opts: { width?: number; type?: 'image' | 'video' } = {},
): string | null {
  if (!publicId && !fallbackUrl) return null
  if (!publicId) return fallbackUrl ?? null
  if (!hasCloudinary()) return fallbackUrl ?? null
  const type = opts.type ?? 'image'
  const width = opts.width ?? 1600
  // We build the URL manually to avoid a round-trip through the SDK on every
  // render — the SDK is heavy and this is a hot path in the viewer.
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME!
  const transforms = `f_auto,q_auto,w_${width},c_limit`
  return `https://res.cloudinary.com/${cloudName}/${type}/upload/${transforms}/${publicId}`
}

function randomId(): string {
  // 8 hex chars — collision-resistant within a single upload folder second.
  return Math.random().toString(16).slice(2, 10)
}

export function allowedMimeFor(type: SignUploadInput['type']): string[] {
  return ALLOWED_MIME[type]
}

export function isCloudinaryConfigured(): boolean {
  return hasCloudinary()
}
