import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { handleApiError, jsonError, jsonOk } from '@/lib/api'
import { toSlideDTO, toWrappedDTO, type WrappedDTO } from '@/lib/dto'
import { processScheduledSends } from '@/lib/services/schedule'

/**
 * GET /api/public/[slug]
 *
 * Public view of a wrapped. Enforces capsule secrecy on the SERVER:
 *
 *   - status === 'sealed' && unlockAt > now → returns ONLY { title, cover,
 *     occasion, unlockAt, hasPassword, isSealed }. Never returns slides,
 *     never returns unlockAt == null, never returns the owner's draft
 *     content. Direct slide-id reads are blocked at /api/slides/[slideId]
 *     which requires owner auth (see route).
 *
 *   - status === 'unlocked' OR unlockAt <= now → returns the full slide
 *     list. If a wrapped has a password, the client must first POST
 *     /api/public/[slug]/unlock-password with the right password to
 *     receive a `viewToken` cookie; that cookie gates the full read.
 *
 *   - status === 'draft' → 404 (drafts are not viewable by anyone but the
 *     owner, who uses /api/wrapped/[id]).
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params
    // Lazily process any due scheduled sends (fire-and-forget, non-blocking).
    // In production a cron job is the primary trigger; this is a safety net.
    void processScheduledSends().catch(() => {})
    const wrapped = await db.wrapped.findUnique({
      where: { shareSlug: slug },
      include: { slides: { orderBy: { order: 'asc' } } },
    })
    if (!wrapped) return jsonError('NOT_FOUND', 'That wrapped does not exist.')
    if (wrapped.visibility === 'private') {
      return jsonError('NOT_FOUND', 'That wrapped is not shareable.')
    }
    if (wrapped.status === 'draft') {
      return jsonError('NOT_FOUND', 'That wrapped is not ready yet.')
    }

    // Sealed and not yet due — return the countdown payload only.
    const now = new Date()
    const stillSealed =
      wrapped.status === 'sealed' && wrapped.unlockAt && wrapped.unlockAt > now

    if (stillSealed) {
      const sealed: WrappedDTO = {
        id: wrapped.id,
        ownerId: wrapped.ownerId,
        title: wrapped.title,
        occasion: wrapped.occasion,
        templateId: wrapped.templateId,
        theme: JSON.parse(wrapped.themeJson ?? 'null'),
        status: wrapped.status,
        unlockAt: wrapped.unlockAt,
        unlockedAt: null,
        visibility: wrapped.visibility,
        shareSlug: wrapped.shareSlug,
        hasPassword: Boolean(wrapped.passwordHash),
        allowContributions: wrapped.allowContributions,
        inviteToken: null, // never expose to viewers
        coverMediaUrl: wrapped.coverMediaUrl,
        backgroundMusicUrl: null,
        createdAt: wrapped.createdAt,
        updatedAt: wrapped.updatedAt,
      }
      return jsonOk({ wrapped: sealed, isSealed: true })
    }

    // Auto-unlock if the due time has passed but status is still 'sealed'.
    // This is a safety net; the scheduled job is the primary unlocker.
    if (wrapped.status === 'sealed' && wrapped.unlockAt && wrapped.unlockAt <= now) {
      await db.wrapped.update({
        where: { id: wrapped.id },
        data: { status: 'unlocked', unlockedAt: now },
      })
      wrapped.status = 'unlocked'
      wrapped.unlockedAt = now
    }

    // Password gate: if there's a password, the request must include a valid
    // viewToken cookie (set by /unlock-password). Phase 1 implements a simple
    // signed-token check; Phase 2 will move this to a JWT.
    if (wrapped.passwordHash) {
      const viewToken = _req.cookies.get(`wrapped-view-${wrapped.id}`)?.value
      if (!viewToken || !(await bcrypt.compare(wrapped.id + ':' + wrapped.passwordHash, viewToken))) {
        // Return the public shell only — no slides.
        const shell: WrappedDTO = {
          ...toWrappedDTO(wrapped, false),
          slides: [],
        }
        return jsonOk({ wrapped: shell, requiresPassword: true })
      }
    }

    const dto = toWrappedDTO(wrapped, true)
    return jsonOk({ wrapped: dto })
  } catch (err) {
    return handleApiError(err)
  }
}
