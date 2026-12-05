'use client'

/**
 * /login — email + password sign-in.
 *
 * Uses react-hook-form + zod (loginSchema). On submit, calls NextAuth's
 * `signIn('credentials', { ..., redirect: false })`. On success, pushes to
 * /dashboard. On error, shows the inline error from copy.auth.login.error.
 *
 * The form is intentionally narrow and centered (the (auth) layout handles
 * that). The password field has a show/hide toggle. A link back to / and a
 * link to /register round out the surface.
 */

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { signIn } from 'next-auth/react'
import { Eye, EyeOff, Loader2, ArrowLeft } from 'lucide-react'
import { loginSchema, type LoginInput } from '@/lib/validators/wrapped'
import { copy } from '@/lib/copy'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function LoginPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (values: LoginInput) => {
    setError(null)
    setSubmitting(true)
    try {
      const res = await signIn('credentials', {
        email: values.email,
        password: values.password,
        redirect: false,
      })
      if (!res || res.error) {
        setError(copy.auth.login.error)
        setSubmitting(false)
        return
      }
      // Small delay so the session cookie is fully written before we
      // navigate to the auth-gated dashboard.
      setTimeout(() => {
        router.push('/dashboard')
        router.refresh()
      }, 200)
    } catch {
      setError(copy.auth.login.error)
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col items-center text-center gap-2">
        <h1 className="text-headline">{copy.auth.login.title}</h1>
        <p className="text-lead max-w-xs">{copy.auth.login.subtitle}</p>
      </header>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{copy.auth.login.emailLabel}</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
          />
          {errors.email ? (
            <p id="email-error" className="text-xs text-danger">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="password">{copy.auth.login.passwordLabel}</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="pr-10"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password ? (
            <p id="password-error" className="text-xs text-danger">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" disabled={submitting} className="mt-2 h-10">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Signing in…</span>
            </>
          ) : (
            <span>{copy.auth.login.submit}</span>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {copy.auth.login.noAccount}{' '}
        <Link
          href="/register"
          className={cn(
            'font-medium text-foreground underline-offset-4 transition hover:underline',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded',
          )}
        >
          {copy.auth.login.register}
        </Link>
      </p>

      <div className="mt-2 flex justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back home
        </Link>
      </div>
    </div>
  )
}
