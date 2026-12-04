import Link from 'next/link'
import { Logo } from '@/components/common/logo'
import { ThemeToggle } from '@/components/common/theme-toggle'
import { Button } from '@/components/ui/button'
import { copy } from '@/lib/copy'

/**
 * 404 — centered, full-screen.
 *
 * Logo at top, the playful copy.notFound.title, the subtitle, and a CTA back
 * to /. Theme toggle in the top-right so users can flip modes if they landed
 * here from a dark link.
 */
export default function NotFound() {
  return (
    <div
      className="relative flex min-h-[100dvh] flex-col items-center justify-center bg-gradient-to-br from-background via-background to-surface px-6 py-10 text-center"
      role="main"
    >
      <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Wrapped home"
        >
          <Logo size={26} />
        </Link>
        <ThemeToggle />
      </div>

      <div className="flex w-full max-w-md flex-col items-center gap-5">
        <p className="text-7xl font-display font-semibold text-brand-gradient" aria-hidden>
          404
        </p>
        <h1 className="text-headline">{copy.notFound.title}</h1>
        <p className="text-lead max-w-sm">{copy.notFound.subtitle}</p>
        <Button asChild size="lg" className="mt-2 h-10">
          <Link href="/">{copy.notFound.cta}</Link>
        </Button>
      </div>
    </div>
  )
}
