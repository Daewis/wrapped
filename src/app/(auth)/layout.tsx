import Link from 'next/link'
import { Logo } from '@/components/common/logo'
import { ThemeToggle } from '@/components/common/theme-toggle'

/**
 * Minimal centered layout for login/register.
 *
 * A simple full-screen centered stage with a dark gradient background. Logo
 * anchors the top, theme toggle sits in the top-right, children are centered.
 * No footer — these screens should feel like a single focused moment.
 *
 * Server component — only <Logo> and <ThemeToggle> are client islands.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="relative flex min-h-[100dvh] flex-col items-center justify-center bg-gradient-to-br from-background via-background to-surface px-4 py-10 sm:px-6"
      role="main"
    >
      {/* Top bar: logo (left) + theme toggle (right) */}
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

      {/* Centered content */}
      <div className="w-full max-w-sm">{children}</div>
    </div>
  )
}
