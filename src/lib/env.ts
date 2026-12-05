import { z } from 'zod'

/**
 * Env validation — fail fast at startup for the things the app cannot boot
 * without. Cloudinary and Brevo are checked lazily at the routes that need
 * them so the rest of the app (landing, auth, dashboard, viewer) still runs
 * in dev without external accounts.
 */
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  NEXTAUTH_SECRET: z.string().min(16, 'NEXTAUTH_SECRET must be at least 16 chars'),
  NEXTAUTH_URL: z.string().url().optional().or(z.literal('')),

  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  BREVO_API_KEY: z.string().optional(),
  BREVO_SENDER_EMAIL: z.string().email().optional().or(z.literal('')),
  BREVO_SENDER_NAME: z.string().optional(),

  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
})

export type Env = z.infer<typeof envSchema>

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n')
    console.error('\n❌ Invalid environment variables:\n' + issues + '\n')
    throw new Error('Invalid environment configuration. See errors above.')
  }
  return parsed.data
}

let cached: Env | null = null

export function env(): Env {
  if (!cached) cached = loadEnv()
  return cached
}

/** True when Cloudinary credentials are present. The upload-sign route 503s otherwise. */
export function hasCloudinary(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  )
}

/** True when Brevo credentials are present. Used to gate email-sending paths. */
export function hasBrevo(): boolean {
  return Boolean(
    process.env.BREVO_API_KEY &&
      process.env.BREVO_SENDER_EMAIL &&
      process.env.BREVO_SENDER_NAME,
  )
}
