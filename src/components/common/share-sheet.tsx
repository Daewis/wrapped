'use client'

import * as React from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Check, Copy, Mail, MessageCircle, Share2, X } from 'lucide-react'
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
  className?: string
}

export function ShareSheet({
  open,
  onClose,
  url,
  title,
  className,
}: ShareSheetProps) {
  const { toast } = useToast()
  const [copied, setCopied] = React.useState(false)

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
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
