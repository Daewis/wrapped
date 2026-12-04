import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'
import { signUploadSchema, MAX_UPLOAD_BYTES } from '@/lib/validators/wrapped'
import {
  signUpload,
  isCloudinaryConfigured,
  ServiceUnavailableError,
  ValidationError,
} from '@/lib/services/cloudinary'

/**
 * POST /api/upload/sign
 * Body: { folder, type, sizeBytes }
 *
 * Returns a Cloudinary signed payload the browser uses to upload directly.
 * 503 when Cloudinary is not configured.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')
    if (!isCloudinaryConfigured()) {
      return jsonError(
        'SERVICE_UNAVAILABLE',
        'Uploads are disabled — Cloudinary is not configured. Add CLOUDINARY_* to .env.',
      )
    }
    const body = await req.json().catch(() => null)
    if (!body) return jsonError('BAD_REQUEST', 'Invalid JSON body.')
    const parsed = signUploadSchema.safeParse(body)
    if (!parsed.success) {
      return jsonError('UNPROCESSABLE', 'Check your details.', parsed.error.flatten().fieldErrors)
    }
    const signed = signUpload(parsed.data)
    return jsonOk({
      signed,
      maxBytes: MAX_UPLOAD_BYTES[parsed.data.type],
    })
  } catch (err) {
    if (err instanceof ServiceUnavailableError) {
      return jsonError('SERVICE_UNAVAILABLE', err.message)
    }
    if (err instanceof ValidationError) {
      return jsonError('UNPROCESSABLE', err.message)
    }
    return handleApiError(err)
  }
}
