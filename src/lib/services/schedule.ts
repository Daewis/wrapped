import { db } from '@/lib/db'
import { sendEmail } from './email'

/**
 * Scheduled send service.
 *
 * Different from the time capsule: a scheduled-send wrapped is fully
 * viewable immediately. The schedule only controls when the "delivered"
 * email goes out to recipients.
 *
 * Implementation: lazily checked on every public route read (see
 * /api/public/[slug]). When a wrapped has `scheduledSendAt` in the past
 * AND `scheduledSendTo` is non-empty, we fire the email and clear the
 * schedule so it only sends once.
 *
 * This avoids needing a separate always-on worker in dev. In production,
 * a cron job (Agenda/node-cron) should call `processScheduledSends()`
 * every few minutes as the primary trigger — the lazy check is a safety net.
 */

export async function processScheduledSends(): Promise<number> {
  const now = new Date()
  const due = await db.wrapped.findMany({
    where: {
      scheduledSendAt: { lte: now },
      NOT: { scheduledSendTo: null },
    },
    select: { id: true, title: true, shareSlug: true, scheduledSendTo: true },
  })

  let sent = 0
  for (const w of due) {
    if (!w.scheduledSendTo) continue
    const recipients = w.scheduledSendTo
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean)
    const shareUrl = `${process.env.NEXTAUTH_URL || ''}/w/${w.shareSlug}`
    for (const to of recipients) {
      // Fire-and-forget — email failure must not block the wrapped.
      void sendEmail({
        kind: 'delivered',
        to,
        fromName: 'Wrapped',
        wrappedTitle: w.title,
        shareUrl,
      }).catch((err) => {
        console.error(`[schedule] failed to email ${to}:`, err)
      })
    }
    // Clear the schedule so it never re-sends.
    await db.wrapped.update({
      where: { id: w.id },
      data: { scheduledSendAt: null },
    })
    sent++
  }
  return sent
}
