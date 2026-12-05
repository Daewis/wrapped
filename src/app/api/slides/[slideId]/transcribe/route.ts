import { NextRequest } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'

export const runtime = 'nodejs'
export const maxDuration = 60

/**
 * POST /api/slides/[slideId]/transcribe
 *
 * Fetches the slide's voice-note audio from Cloudinary, base64-encodes it,
 * and sends it to Whisper via the z-ai-web-dev-sdk. Returns the transcript
 * text so the client can populate the slide's `content.transcript` field.
 *
 * The route is owner-gated (same as PATCH /api/slides/[slideId]).
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slideId: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) return jsonError('UNAUTHORIZED', 'Sign in first.')

    const { slideId } = await params
    const slide = await db.slide.findUnique({
      where: { id: slideId },
      include: { wrapped: { select: { ownerId: true } } },
    })
    if (!slide) return jsonError('NOT_FOUND', 'That slide does not exist.')
    if (slide.wrapped.ownerId !== user.id) return jsonError('FORBIDDEN', 'Not yours.')
    if (slide.type !== 'voiceNote') {
      return jsonError('BAD_REQUEST', 'Only voice note slides can be transcribed.')
    }

    // Find the audio media item.
    const media = (() => {
      try {
        const arr = JSON.parse(slide.mediaJson || '[]') as Array<{
          type: string
          url: string
        }>
        return arr.find((m) => m.type === 'audio')
      } catch {
        return null
      }
    })()
    if (!media?.url) {
      return jsonError('BAD_REQUEST', 'No audio file on this slide. Upload one first.')
    }

    // Fetch the audio file from Cloudinary.
    const audioRes = await fetch(media.url)
    if (!audioRes.ok) {
      return jsonError('SERVICE_UNAVAILABLE', 'Could not download the audio file.')
    }
    const audioBuf = Buffer.from(await audioRes.arrayBuffer())
    // 25 MB cap — Whisper has its own limits, and this protects our memory.
    if (audioBuf.length > 25 * 1024 * 1024) {
      return jsonError('BAD_REQUEST', 'Audio file is too large to transcribe (max 25 MB).')
    }
    const base64 = audioBuf.toString('base64')

    // Send to Whisper via the z-ai SDK.
    let zai: Awaited<ReturnType<typeof ZAI.create>>
    try {
      zai = await ZAI.create()
    } catch {
      return jsonError(
        'SERVICE_UNAVAILABLE',
        'Transcription service is not configured. Try again later.',
      )
    }

    const response = await zai.audio.asr.create({ file_base64: base64 })
    const transcript = (response as { text?: string }).text?.trim() ?? ''

    if (!transcript) {
      return jsonError('UNPROCESSABLE', 'Could not transcribe this audio. Is there clear speech?')
    }

    return jsonOk({ transcript })
  } catch (err) {
    return handleApiError(err)
  }
}
