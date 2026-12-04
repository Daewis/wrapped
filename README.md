# Wrapped

> Turn your year, or any special occasion, into a beautiful story-style experience of photos, videos, music, voice notes, and words — then send it to someone through a link.

**Make someone feel something in under 60 seconds.**

---

## Stack

This Phase 0 + Phase 1 delivery is built on Next.js 16 (App Router) + TypeScript, with Prisma + SQLite for local development (MongoDB Atlas for production — see [Database](#database)).

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router) | Single deployable, native OG previews, server components for the public viewer |
| Language | TypeScript (strict) | Type safety end-to-end |
| Styling | Tailwind CSS 4 + shadcn/ui | Fast, consistent, accessible-by-default |
| Motion | Framer Motion | Story-style transitions, spring physics, reduced-motion aware |
| Data fetching | TanStack Query | Server-state caching, optimistic UI |
| Forms | React Hook Form + Zod | Type-safe validation |
| Database | Prisma + SQLite (dev) / MongoDB Atlas (prod) | Portable schema, single source of truth |
| Auth | NextAuth.js v4 (Credentials, JWT cookies) | httpOnly secure cookies, no session DB |
| Media | Cloudinary (signed direct uploads) | Browser → Cloudinary, server never touches bytes |
| Email | Brevo (transactional) | Phase 3 unlock emails; stubbed in Phase 1 |
| Tests | Vitest + React Testing Library | Fast unit + integration tests |

### Spec deviations (flagged per the master prompt)

The original spec fixes the stack as React + Vite (client) + Express (server) + MongoDB + Mongoose. We deviated in three places, each approved up front:

1. **Next.js instead of Vite + Express.** Single deployable to Vercel, native OG previews for `/w/[slug]` shares, server components keep the public viewer fast and secret-by-default. API routes replace Express controllers — the architecture (routes → services → models) is preserved.
2. **Prisma instead of Mongoose.** Prisma gives us a portable schema (SQLite for dev, MongoDB for prod with a one-line `provider` swap) and end-to-end type safety. The schema is designed to be MongoDB-friendly: flexible slide content lives in a JSON field, and the spec's `Wrapped { status, unlockAt }` index is preserved.
3. **NextAuth instead of custom JWT.** httpOnly Secure cookies out of the box, JWT session strategy (no session-cleanup job needed), ready for Google OAuth in Phase 7. Credentials provider uses bcrypt — same as the spec.

## Quick start (under 5 minutes)

```bash
# 1. Install deps
bun install

# 2. Copy env and fill in your Cloudinary keys (Brevo optional in Phase 1)
cp .env.example .env
# Edit .env — at minimum set NEXTAUTH_SECRET (any 32+ char string)

# 3. Push the database schema
bun run db:push

# 4. Seed demo data (creates demo@wrapped.app / password12345)
bun run db:seed

# 5. Start the dev server
bun run dev
```

Open `http://localhost:3000`. You'll see the landing page. Sign in with `demo@wrapped.app` / `password12345` to see the dashboard, or visit `/w/demo` to see a fully-populated demo wrapped.

Without Cloudinary keys, the landing, auth, dashboard, create, edit (text content), and viewer all work. Only media uploads are disabled (they return 503 with a clear message).

## Project structure

```
wrapped/
├── prisma/
│   ├── schema.prisma           # User, Account, Session, VerificationToken, Wrapped, Slide
│   └── seed.ts                 # Demo user + demo wrapped + sealed capsule
├── src/
│   ├── app/
│   │   ├── page.tsx            # Landing page (only route visible in sandbox preview)
│   │   ├── layout.tsx          # Root layout: fonts, providers, theme
│   │   ├── globals.css         # Brand tokens, occasion themes, fluid type scale
│   │   ├── not-found.tsx
│   │   ├── (auth)/             # /login, /register (centered auth layout)
│   │   ├── (app)/              # /dashboard, /create, /edit/[id] (header + footer layout)
│   │   ├── w/[slug]/           # Public viewer — sealed, password, unlocked states
│   │   └── api/
│   │       ├── auth/[...nextauth]/   # NextAuth handler
│   │       ├── auth/register/        # POST create user
│   │       ├── me/                   # GET current user
│   │       ├── wrapped/              # GET list, POST create
│   │       ├── wrapped/[id]/         # GET, PATCH, DELETE
│   │       ├── wrapped/[id]/slides/  # GET, POST
│   │       ├── wrapped/[id]/slides/reorder/  # PUT
│   │       ├── slides/[slideId]/     # PATCH, DELETE
│   │       ├── upload/sign/          # POST Cloudinary signed upload
│   │       └── public/[slug]/        # GET (sealed secrecy), /unlock-password POST
│   ├── components/
│   │   ├── ui/                 # shadcn/ui base components
│   │   ├── common/             # Logo, ThemeToggle, EmptyState, ErrorState, LoadingState
│   │   ├── slides/             # 10 slide-type components + SlideRenderer
│   │   ├── editor/             # SlideList, SlideEditor, MediaUploader, ThemePicker
│   │   ├── viewer/             # StoryViewer, Countdown
│   │   ├── providers.tsx       # React Query + NextAuth SessionProvider
│   │   └── theme-provider.tsx  # Dark/light theme context
│   ├── hooks/
│   │   ├── use-wrapped.ts      # React Query hooks for all API endpoints
│   │   ├── use-toast.ts        # shadcn toast hook
│   │   └── use-mobile.ts       # responsive helper
│   ├── lib/
│   │   ├── api.ts              # Central error handler + ApiError class
│   │   ├── api-client.ts       # Typed fetch wrapper + ApiClientError
│   │   ├── auth.ts             # NextAuth config
│   │   ├── copy.ts             # All microcopy in one place
│   │   ├── db.ts               # Prisma client singleton
│   │   ├── dto.ts              # Slide/Wrapped DTOs (handles JSON encoding)
│   │   ├── env.ts              # Zod-validated env, fail-fast
│   │   ├── session.ts          # getCurrentUser() helper
│   │   ├── utils.ts            # cn() class merger
│   │   ├── services/
│   │   │   ├── cloudinary.ts   # signUpload, optimisedUrl
│   │   │   ├── email.ts        # Brevo (stubbed in Phase 1)
│   │   │   └── share.ts        # nanoid slugs + invite tokens
│   │   └── validators/
│   │       ├── slides.ts       # Per-slide-type Zod schemas + defaultContent
│   │       └── wrapped.ts      # Auth + wrapped + slide request validators
│   └── templates/
│       └── index.ts            # 7 occasion templates (theme, slides, prompts)
├── prisma/schema.prisma
├── .env.example
├── package.json
├── vitest.config.ts
└── README.md
```

## Architecture diagram

```mermaid
flowchart LR
  Browser[Browser] -->|NextAuth cookie| NextJS[Next.js App Router]
  NextJS -->|Server Components| Viewer[/w/:slug viewer]
  NextJS -->|API Routes| API[Route Handlers]
  API -->|Zod validate| Services[Service Layer]
  Services -->|Prisma Client| DB[(SQLite dev / MongoDB Atlas prod)]
  Services -->|signed payload| Cloudinary[Cloudinary CDN]
  Services -->|POST email| Brevo[Brevo API]
  Browser -->|direct upload| Cloudinary
  Browser -->|React Query| API
```

## What's in Phase 0 + Phase 1

### Phase 0 — Foundation
- Repo, tooling, ESLint, Prettier-friendly config
- Prisma schema (User, Account, Session, VerificationToken, Wrapped, Slide) with the spec's `Wrapped { status, unlockAt }` index
- Zod env validation (fail-fast)
- Brand design tokens: dark-first palette, light variant, per-occasion theme gradients, fluid type scale via `clamp()`
- Fraunces (display) + Inter (body) fonts with `font-display: swap`
- All microcopy in `src/lib/copy.ts`
- 7 occasion templates with default slide sequences and writing prompts
- Per-slide-type Zod validators with `defaultContent()`

### Phase 1 — Core features
- **Auth:** register, login, NextAuth credentials provider, JWT in httpOnly Secure cookies, bcrypt password hashing
- **Dashboard:** list of your wrappeds with status badges (draft / sealed / unlocked), delete with confirm
- **Create wrapped:** occasion picker, dialog for title, pre-populates the template's default slide sequence
- **Slide CRUD:** create, update, delete, reorder (drag-and-drop with @dnd-kit)
- **Editor:** per-slide-type forms, autosave (800ms debounce), save status indicator, theme picker, preview
- **10 slide types:** intro, photo collage, video, voice note (custom audio UI), stats (count-up), top songs, letter, quote, timeline, outro
- **Story viewer:** tap zones, progress bar, auto-advance, pause-on-hold, keyboard nav, reduced-motion aware
- **Cloudinary uploads:** signed direct browser uploads with progress, type + size validation, optimised delivery URLs
- **Public viewer:** sealed state (countdown only — server enforces secrecy), password-protected state, unlocked state
- **Capsule secrecy:** the public API never returns slide content while a wrapped is sealed — verified by integration test
- **Seed data:** demo user, demo "Year in Review" wrapped at `/w/demo`, sealed capsule wrapping in 7 days
- **Tests:** 26 passing Vitest tests covering slide validators, slug generators, and capsule secrecy

## Security checklist

- [x] Capsule secrecy enforced on the server (the public route returns only `{ title, cover, occasion, unlockAt, hasPassword }` while sealed — never slides, never content)
- [x] bcrypt password hashing (12 rounds) for both users and password-protected wrappeds
- [x] JWT in httpOnly Secure SameSite=Lax cookies
- [x] Zod validation on every API input, including per-slide-type `content`
- [x] Cloudinary signed uploads with type + size caps (image 15MB, video 50MB, audio 10MB)
- [x] Unguessable slugs (12-char nanoid, ambiguous chars excluded) and invite tokens (32-char)
- [x] Owner-only checks on every wrapped/slide mutation
- [x] Strict CORS via same-origin (App Router API routes inherit Next.js defaults)
- [x] No PII in logs (only the email-stub path logs recipient email, and only when Brevo is unconfigured — visible in dev console, not production)
- [ ] Rate limiting — lands in Phase 2 (auth, public, contribution routes)
- [ ] Helmet-equivalent security headers — Next.js defaults are reasonable; Phase 2 will add a strict CSP via `next.config.ts`

## Accessibility

- Semantic HTML throughout (`<main>`, `<header>`, `<section>`, `<h1>`–`<h3>`, `<blockquote>` for quotes)
- Keyboard navigation in the story viewer (Arrow keys, Space, Escape)
- Visible focus rings on every interactive element
- Reduced-motion mode respected via `prefers-reduced-motion` (Framer Motion's `useReducedMotion` + CSS overrides)
- Alt-text prompts in the media uploader
- Touch targets minimum 44px on mobile

## Running tests

```bash
bun run test          # one-shot
bun run test:watch    # watch mode
```

26 tests across 3 files:
- `src/lib/validators/slides.test.ts` — 13 tests covering every slide type's Zod schema
- `src/lib/services/share.test.ts` — 5 tests for slug and invite-token generation
- `src/lib/services/capsule.test.ts` — 8 tests for capsule secrecy (the spec's high-risk path)

## Database

The Prisma schema is at `prisma/schema.prisma`. Dev uses SQLite (a single `dev.db` file); production switches to MongoDB Atlas by changing two lines:

```prisma
datasource db {
  provider = "mongodb"              // was "sqlite"
  url      = env("DATABASE_URL")    // mongodb+srv://...
}
```

The schema is designed to be MongoDB-portable: flexible slide content lives in a `String` field (`contentJson`) that the application JSON-encodes/decodes. On MongoDB you can switch this to Prisma's native `Json` type with no logic changes.

Indexes:
- `Wrapped { status, unlockAt }` — the unlock job's primary query (Phase 3)
- `Wrapped { ownerId }` — dashboard list
- `Wrapped { shareSlug }` unique — public lookup
- `Slide { wrappedId, order }` unique — reorder safety
- `Slide { wrappedId }` — slide list

## Deployment

**Vercel (recommended for the Next.js app):**
1. Push the repo to GitHub
2. Import into Vercel
3. Set env vars (see `.env.example`)
4. Set `DATABASE_URL` to your MongoDB Atlas connection string
5. Change `provider = "mongodb"` in `prisma/schema.prisma`
6. Run `bun run db:push` once (or use `prisma migrate deploy` for prod)
7. Deploy

**MongoDB Atlas:** free tier M0 is sufficient for early traffic. Enable backups (daily snapshots).

**Cloudinary:** free tier covers ~25GB bandwidth/month. Set upload presets to `unsigned=false` (we use signed uploads).

**Brevo:** free tier 300 emails/day. The Phase 3 unlock job will batch emails to stay under the limit.

## Known limitations (Phase 1)

- No rate limiting yet — lands in Phase 2 along with stricter CSP
- The OG preview for `/w/[slug]` is generic; Phase 2 will add per-wrapped OG image generation via `@vercel/og`
- Collaborative contributions and reactions are stubbed (models not yet in the schema) — land in Phase 5
- The MP4 export, AI assist, imports, analytics, and PWA features are Phase 6–7
- Time capsule unlock job (Agenda/node-cron) is Phase 3 — until then, sealed wrappeds auto-unlock lazily on first view after `unlockAt` (the public route does this as a safety net)

## What's next

| Phase | Scope | Status |
|---|---|---|
| 0 | Repo, tooling, design tokens, env, CI | ✅ Done |
| 1 | Auth, dashboard, create, slide CRUD, Cloudinary uploads, basic viewer | ✅ Done |
| 2 | Story viewer polish, shareable link, password protection, OG previews, rate limiting | Next |
| 3 | Time capsule: seal, countdown, unlock job, Brevo emails | — |
| 4 | All occasion templates, themes, copy and prompts | Templates done; full copy review in Phase 4 |
| 5 | Collaborative contributions, moderation, reactions | — |
| 6 | MP4 export | — |
| 7 | AI writing assist, imports, analytics, PWA | — |

## License

MIT. Built with care.
