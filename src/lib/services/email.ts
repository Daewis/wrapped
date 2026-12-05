import { hasBrevo } from '@/lib/env'

/**
 * Email service — Brevo transactional API.
 *
 * Phase 1: stubbed — emails log to console. The real Brevo calls land in
 * Phase 3 alongside the capsule-unlock job. The signature is final so call
 * sites do not need to change.
 */

export type EmailTemplate =
  | { kind: 'welcome'; to: string; name: string }
  | { kind: 'sealed'; to: string; ownerName: string; wrappedTitle: string; unlockAt: Date; shareUrl: string }
  | { kind: 'invite'; to: string; ownerName: string; wrappedTitle: string; contributeUrl: string }
  | { kind: 'delivered'; to: string; fromName: string; wrappedTitle: string; shareUrl: string }
  | { kind: 'unlocked'; to: string; wrappedTitle: string; shareUrl: string }
  | { kind: 'reaction'; to: string; fromName: string; wrappedTitle: string; reaction: string; shareUrl: string }

export async function sendEmail(template: EmailTemplate): Promise<void> {
  if (!hasBrevo()) {
    // Phase 1: log instead of failing. Marked clearly so it's visible in dev.
    console.log(
      `[email:stub] ${template.kind} → ${template.to}\n` +
        JSON.stringify(template, null, 2),
    )
    return
  }

  // Phase 3 will implement the real Brevo fetch here. Keeping the call site
  // stable now so unlock-job code can be written without rework.
  const payload = buildBrevoPayload(template)
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': process.env.BREVO_API_KEY!,
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const text = await res.text()
    // Log but do not throw — email failure must not break the unlock flow.
    console.error(`[email] Brevo error ${res.status}: ${text}`)
  }
}

function buildBrevoPayload(t: EmailTemplate) {
  const sender = {
    email: process.env.BREVO_SENDER_EMAIL!,
    name: process.env.BREVO_SENDER_NAME ?? 'Wrapped',
  }
  switch (t.kind) {
    case 'welcome':
      return {
        sender,
        to: [{ email: t.to, name: t.name }],
        subject: `Welcome to Wrapped, ${t.name}`,
        htmlContent: `<p>Hi ${t.name},</p><p>You are in. Your first wrapped is about five minutes away.</p>`,
      }
    case 'sealed':
      return {
        sender,
        to: [{ email: t.to }],
        subject: `Your wrapped "${t.wrappedTitle}" is sealed`,
        htmlContent: `<p>Sealed until ${t.unlockAt.toISOString()}.</p><p>Share: ${t.shareUrl}</p>`,
      }
    case 'invite':
      return {
        sender,
        to: [{ email: t.to }],
        subject: `${t.ownerName} invited you to add to "${t.wrappedTitle}"`,
        htmlContent: `<p>Add your photos and words: ${t.contributeUrl}</p>`,
      }
    case 'delivered':
      return {
        sender,
        to: [{ email: t.to }],
        subject: `${t.fromName} sent you a wrapped: ${t.wrappedTitle}`,
        htmlContent: `<p>Open it: ${t.shareUrl}</p>`,
      }
    case 'unlocked':
      return {
        sender,
        to: [{ email: t.to }],
        subject: `Your wrapped "${t.wrappedTitle}" is unlocked`,
        htmlContent: `<p>It is time. Open it: ${t.shareUrl}</p>`,
      }
    case 'reaction':
      return {
        sender,
        to: [{ email: t.to }],
        subject: `${t.fromName} reacted to "${t.wrappedTitle}"`,
        htmlContent: `<p>${t.fromName} sent ${t.reaction}. See it: ${t.shareUrl}</p>`,
      }
  }
}
