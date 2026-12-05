import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'

/**
 * NextAuth config — Credentials provider, JWT session (httpOnly cookie).
 *
 * Why JWT over database sessions: simpler ops, no session-cleanup job,
 * works on serverless. The JWT is signed with NEXTAUTH_SECRET and stored
 * in an httpOnly Secure cookie (see `cookies` below).
 *
 * We extend the JWT and session types with the user's database id so the
 * API can resolve the owner without an extra lookup on every request.
 */
declare module 'next-auth' {
  interface Session {
    user: { id: string; email: string; name?: string | null; image?: string | null }
  }
  interface JWT {
    uid?: string
  }
}

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 30 }, // 30 days
  // Infer the host from the request so the session cookie is set for the
  // correct domain (localhost in dev, the preview domain in the sandbox,
  // the production domain in prod). Without this, a hardcoded NEXTAUTH_URL
  // causes cookies to be set for the wrong domain → session never sticks →
  // redirect loop on auth-gated pages.
  trustHost: true,
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    CredentialsProvider({
      name: 'Email & password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(creds) {
        if (!creds?.email || !creds?.password) return null
        const email = creds.email.toLowerCase().trim()
        const user = await db.user.findUnique({ where: { email } })
        if (!user || !user.passwordHash) return null
        const ok = await bcrypt.compare(creds.password, user.passwordHash)
        if (!ok) return null
        return { id: user.id, email: user.email, name: user.name ?? undefined, image: user.image ?? undefined }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.uid = user.id
      return token
    },
    async session({ session, token }) {
      if (session.user && token.uid) session.user.id = token.uid
      return session
    },
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === 'production'
          ? '__Secure-next-auth.session-token'
          : 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
}

export type AuthSession = Awaited<ReturnType<typeof import('next-auth').getServerSession>>
