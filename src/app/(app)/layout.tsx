import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/common/logo'
import { ThemeToggle } from '@/components/common/theme-toggle'

/**
 * Shared layout for the authenticated app surface (dashboard, editor, etc.).
 *
 * Sticky header with: logo (left) → back-to-dashboard link (right of logo,
 * icon-only on small screens) → theme toggle (right). The content area below
 * scrolls naturally; the footer sticks to the bottom via `mt-auto` semantics
 * (`flex-1` on <main>).
 *
 * This is a server component — the only client islands are <Logo>,
 * <ThemeToggle>, and <Link> (built-in).
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header
        className="bg-glass sticky top-0 z-40 border-b border-border"
        role="banner"
      >
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Wrapped home"
          >
            <Logo size={26} />
          </Link>

          <div className="flex-1" />

          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm text-muted-foreground transition hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>

          <ThemeToggle />
        </div>
      </header>

      <main
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6"
        role="main"
      >
        {children}
      </main>

      <footer
        className="border-t border-border py-4 text-center text-xs text-muted-foreground"
        role="contentinfo"
      >
        {`© ${new Date().getFullYear()} Wrapped — Made with care, for the people you care about.`}
      </footer>
    </div>
  )
}
