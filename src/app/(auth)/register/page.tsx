'use client'

/**
 * /register — name + email + password sign-up.
 *
 * Uses react-hook-form + zod (registerSchema). On submit, calls
 * `useRegister().mutateAsync(input)` to create the account, then immediately
 * signs the user in via NextAuth's `signIn('credentials', { ..., redirect: false })`
 * and routes to /dashboard. Toasts `copy.toast.welcome` on success.
 *
 * Error handling:
 *   - ApiClientError with code 'CONFLICT' → inline `copy.auth.register.error`.
 *   - Anything else → toast `copy.toast.error`.
 */

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { signIn } from 'next-auth/react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { registerSchema, type RegisterInput } from '@/lib/validators/wrapped'
import { useRegister } from '@/hooks/use-wrapped'
import { ApiClientError } from '@/lib/api-client'
import { copy } from '@/lib/copy'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function RegisterPage() {
  const router = useRouter()
  const { toast } = useToast()
  const registerMutation = useRegister()

  const [showPassword, setShowPassword] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  const onSubmit = async (values: RegisterInput) => {
    setError(null)
    try {
      await registerMutation.mutateAsync(values)
      // Account created — sign the user in immediately.
      const res = await signIn('credentials', {
        email: values.email,
        password: values.password,
        redirect: false,
      })
      if (!res || res.error) {
        // Account exists but sign-in failed — send them to /login to retry.
        router.push('/login')
        return
      }
      toast({ title: copy.toast.welcome })
      // Small delay so the session cookie is fully written before we
      // navigate to the auth-gated dashboard. Without this, the dashboard's
      // useMe() can fire before the cookie settles and redirect to /login.
      setTimeout(() => {
        router.push('/dashboard')
        router.refresh()
      }, 200)
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'CONFLICT') {
        setError(copy.auth.register.error)
      } else {
        toast({
          variant: 'destructive',
          title: copy.toast.error,
          description:
            err instanceof ApiClientError ? err.message : copy.errors.generic,
        })
      }
    }
  }

  const submitting = registerMutation.isPending

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col items-center text-center gap-2">
        <h1 className="text-headline">{copy.auth.register.title}</h1>
        <p className="text-lead max-w-xs">{copy.auth.register.subtitle}</p>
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
          <Label htmlFor="name">{copy.auth.register.nameLabel}</Label>
          <Input
            id="name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'name-error' : undefined}
            {...register('name')}
          />
          {errors.name ? (
            <p id="name-error" className="text-xs text-danger">
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{copy.auth.register.emailLabel}</Label>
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
          <Label htmlFor="password">{copy.auth.register.passwordLabel}</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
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
          <p className="text-xs text-muted-foreground">{copy.auth.register.passwordHint}</p>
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
              <span>Creating…</span>
            </>
          ) : (
            <span>{copy.auth.register.submit}</span>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {copy.auth.register.hasAccount}{' '}
        <Link
          href="/login"
          className={cn(
            'font-medium text-foreground underline-offset-4 transition hover:underline',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded',
          )}
        >
          {copy.auth.register.login}
        </Link>
      </p>
    </div>
  )
}
