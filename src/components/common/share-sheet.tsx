'use client'

import * as React from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Check, Clock, Copy, Loader2, Mail, MessageCircle, Share2, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { copy as copyText } from '@/lib/copy'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

/**
 * ShareSheet — a slide-up panel with everything needed to share a wrapped.
 *
 * - Big QR code for scan-to-open (great for Instagram Status / WhatsApp)
 * - Copy-link button with "Copied" feedback
 * - WhatsApp deep link (pre-fills a message)
 * - Email link (opens default mail client)
 * - Native share API on supported devices (mobile Safari/Chrome)
 *
 * The sheet is a controlled component: parent passes `open` + `onClose`.
 */

export type ShareSheetProps = {
  open: boolean
  onClose: () => void
  url: string
  title: string
  /** Wrapped id — when present, scheduled-send controls are shown. */
  wrappedId?: string
  className?: string
}

export function ShareSheet({
  open,
  onClose,
  url,
  title,
  wrappedId,
  className,
}: ShareSheetProps) {
  const { toast } = useToast()
  const [copied, setCopied] = React.useState(false)
  const [scheduledAt, setScheduledAt] = React.useState('')
  const [scheduledTo, setScheduledTo] = React.useState('')
  const [savingSchedule, setSavingSchedule] = React.useState(false)
  const [existingSchedule, setExistingSchedule] = React.useState<string | null>(null)

  const message = `I made you a wrapped — "${title}". Open it: ${url}`

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast({ title: copyText.share.copied })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({
        variant: 'destructive',
        title: copyText.toast.error,
        description: 'Could not copy. Long-press the link to copy manually.',
      })
    }
  }

  const onNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) return
    try {
      await navigator.share({
        title: `${title} — Wrapped`,
        text: message,
        url,
      })
    } catch {
      // User cancelled — no-op.
    }
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`
  const emailUrl = `mailto:?subject=${encodeURIComponent(`${title} — Wrapped`)}&body=${encodeURIComponent(message)}`

  // Fetch existing schedule when the sheet opens.
  React.useEffect(() => {
    if (!open || !wrappedId) return
    void (async () => {
      try {
        const res = await fetch(`/api/wrapped/${wrappedId}`, { credentials: 'same-origin' })
        if (!res.ok) return
        const data = await res.json()
        if (data?.wrapped?.scheduledSendAt) {
          setExistingSchedule(data.wrapped.scheduledSendAt)
        } else {
          setExistingSchedule(null)
        }
      } catch {}
    })()
  }, [open, wrappedId])

  const saveSchedule = async () => {
    if (!wrappedId || !scheduledAt || !scheduledTo) return
    setSavingSchedule(true)
    try {
      // datetime-local gives "2026-12-25T14:30" — convert to ISO
      const iso = new Date(scheduledAt).toISOString()
      const res = await fetch(`/api/wrapped/${wrappedId}/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          scheduledSendAt: iso,
          scheduledSendTo: scheduledTo,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error?.message ?? 'Could not schedule')
      }
      const data = await res.json()
      setExistingSchedule(data.scheduledSendAt)
      toast({ title: 'Scheduled', description: `Email will send ${new Date(data.scheduledSendAt).toLocaleString()}` })
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not schedule',
        description: err instanceof Error ? err.message : 'Try again?',
      })
    } finally {
      setSavingSchedule(false)
    }
  }

  const cancelSchedule = async () => {
    if (!wrappedId) return
    setSavingSchedule(true)
    try {
      await fetch(`/api/wrapped/${wrappedId}/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ scheduledSendAt: null }),
      })
      setExistingSchedule(null)
      setScheduledAt('')
      setScheduledTo('')
      toast({ title: 'Schedule cancelled' })
    } finally {
      setSavingSchedule(false)
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="share-sheet"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={copyText.share.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden
          />

          <motion.div
            className={cn(
              'relative z-10 w-full max-w-md rounded-t-3xl border border-border bg-card p-6 shadow-2xl sm:rounded-3xl',
              'max-h-[90vh] overflow-y-auto scroll-thin',
              className,
            )}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            {/* Drag handle (mobile only) */}
            <div
              className="mx-auto mb-4 h-1 w-10 rounded-full bg-border sm:hidden"
              aria-hidden
            />

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-title">{copyText.share.title}</h2>
                <p className="text-sm text-muted-foreground">{copyText.share.subtitle}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close"
                className="shrink-0"
                onClick={onClose}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* QR code */}
            <div className="mt-5 flex flex-col items-center gap-3">
              <div className="rounded-2xl border border-border bg-white p-4">
                <QRCodeCanvas
                  value={url}
                  size={180}
                  includeMargin={false}
                  level="M"
                  fgColor="#0B0B14"
                  bgColor="#FFFFFF"
                />
              </div>
              <p className="text-center text-xs text-muted-foreground">
                Scan to open on any phone
              </p>
            </div>

            {/* Link + copy */}
            <div className="mt-5 grid gap-2">
              <Label htmlFor="share-url">Link</Label>
              <div className="flex gap-2">
                <Input
                  id="share-url"
                  readOnly
                  value={url}
                  className="text-sm"
                  onFocus={(e) => e.target.select()}
                />
                <Button
                  type="button"
                  onClick={onCopy}
                  className="shrink-0"
                  variant={copied ? 'secondary' : 'default'}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span className="hidden sm:inline">{copyText.share.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span className="hidden sm:inline">{copyText.share.copyLink}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Share targets */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-surface/60 text-sm font-medium transition hover:bg-surface"
              >
                <MessageCircle className="h-4 w-4 text-success" />
                <span className="hidden sm:inline">{copyText.share.whatsapp}</span>
                <span className="sm:hidden">WhatsApp</span>
              </a>
              <a
                href={emailUrl}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-surface/60 text-sm font-medium transition hover:bg-surface"
              >
                <Mail className="h-4 w-4 text-brand" />
                <span className="hidden sm:inline">{copyText.share.email}</span>
                <span className="sm:hidden">Email</span>
              </a>
              {typeof navigator !== 'undefined' && navigator.share ? (
                <button
                  type="button"
                  onClick={onNativeShare}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-surface/60 text-sm font-medium transition hover:bg-surface"
                >
                  <Share2 className="h-4 w-4" />
                  <span>More</span>
                </button>
              ) : null}
            </div>

            {/* Scheduled send — different from time capsule. The wrapped is
                viewable immediately; this only schedules when the "delivered"
                email goes out. */}
            {wrappedId ? (
              <div className="mt-5 rounded-xl border border-border bg-surface/40 p-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-brand-accent-2" />
                  <h3 className="text-sm font-semibold">Schedule send</h3>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  The wrapped is viewable now. Pick when the delivery email goes out.
                </p>
                {existingSchedule ? (
                  <p className="mt-2 rounded-md bg-brand/10 px-2 py-1 text-xs text-brand">
                    Scheduled for {new Date(existingSchedule).toLocaleString()}
                  </p>
                ) : null}
                <div className="mt-3 grid gap-2">
                  <Label htmlFor="sched-to" className="text-xs">Recipient emails (comma-separated)</Label>
                  <Input
                    id="sched-to"
                    type="email"
                    multiple
                    placeholder="mum@example.com, dad@example.com"
                    value={scheduledTo}
                    onChange={(e) => setScheduledTo(e.target.value)}
                  />
                  <Label htmlFor="sched-at" className="text-xs">Send at</Label>
                  <Input
                    id="sched-at"
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={saveSchedule}
                      disabled={savingSchedule || !scheduledAt || !scheduledTo}
                      className="h-8"
                    >
                      {savingSchedule ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Saving…
                        </>
                      ) : (
                        'Schedule'
                      )}
                    </Button>
                    {existingSchedule ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={cancelSchedule}
                        disabled={savingSchedule}
                        className="h-8"
                      >
                        Cancel schedule
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
