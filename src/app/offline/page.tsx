'use client'

import Link from 'next/link'
import { Logo } from '@/components/common/logo'
import { Button } from '@/components/ui/button'
import { copy } from '@/lib/copy'

/**
 * Offline fallback page — shown by the service worker when a navigation
 * fails and there's no cached shell. Kept minimal so it loads instantly
 * from the precache.
 */
export default function OfflinePage() {
  return (
    <div
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 bg-background px-6 py-10 text-center"
      role="main"
    >
      <Logo size={32} />
      <div className="flex flex-col items-center gap-3">
        <p className="text-7xl font-display font-semibold text-brand-gradient" aria-hidden>
          Offline
        </p>
        <h1 className="text-headline">You are offline.</h1>
        <p className="text-lead max-w-sm">
          We cannot reach the internet right now. Any wrapped you have already
          opened will still play. Hang tight — your network should be back in a moment.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link href="/">Try again</Link>
      </Button>
      <p className="text-xs text-muted-foreground">{copy.brand.tagline}</p>
    </div>
  )
}
