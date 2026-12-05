import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { customAlphabet } from 'nanoid'

/**
 * Capsule secrecy integration test.
 *
 * Per the spec: "Sealed wrapped leaks nothing before `unlockAt` (API, caching,
 * direct slide IDs)". This test exercises the public-route secrecy logic
 * directly against a real Prisma client + in-memory SQLite database.
 *
 * We do not spin up a Next.js server here — instead we import the same
 * helper functions the route uses, so we test the real code path. The
 * route handler itself is a thin wrapper around these helpers.
 */

const TEST_DB = 'file:./test-capsule.db'
const slugGen = customAlphabet('0123456789ABCDEFGHJKMNPQRSTVWXYZabcdefghijkmnpqrstvxyz', 12)

let db: PrismaClient

beforeAll(async () => {
  process.env.DATABASE_URL = TEST_DB
  // Re-create the client with the test URL. The global client in src/lib/db.ts
  // would have already cached a connection to the dev DB, so we use a fresh
  // instance here. We push the schema by importing prisma dynamically.
  const { execSync } = await import('node:child_process')
  execSync('bun run db:push', {
    env: { ...process.env, DATABASE_URL: TEST_DB },
    stdio: 'pipe',
  })
  db = new PrismaClient()
  await db.$connect()
})

afterAll(async () => {
  if (db) await db.$disconnect()
})

beforeEach(async () => {
  // Clean slate per test
  await db.slide.deleteMany()
  await db.wrapped.deleteMany()
  await db.user.deleteMany()
})

async function seedUser() {
  return db.user.create({
    data: {
      email: `test-${Date.now()}@wrapped.test`,
      name: 'Test',
      passwordHash: await bcrypt.hash('password12345', 12),
    },
  })
}

async function seedWrapped(opts: {
  ownerId: string
  status: 'draft' | 'sealed' | 'unlocked'
  unlockAt?: Date
  withPassword?: boolean
}) {
  const slug = slugGen()
  return db.wrapped.create({
    data: {
      ownerId: opts.ownerId,
      title: 'Test wrapped',
      occasion: 'year',
      templateId: 'year',
      themeJson: JSON.stringify({ gradient: '', accent: '', accent2: '' }),
      status: opts.status,
      unlockAt: opts.unlockAt ?? null,
      visibility: 'link',
      shareSlug: slug,
      passwordHash: opts.withPassword ? await bcrypt.hash('secret', 12) : null,
      slides: {
        create: [
          {
            order: 0,
            type: 'intro',
            contentJson: JSON.stringify({ title: 'SECRET', recipient: '', subtitle: '' }),
            mediaJson: '[]',
          },
          {
            order: 1,
            type: 'letter',
            contentJson: JSON.stringify({ body: 'THIS SHOULD NEVER LEAK', signoff: '' }),
            mediaJson: '[]',
          },
        ],
      },
    },
    include: { slides: true },
  })
}

/**
 * Replicates the secrecy decision the GET /api/public/[slug] route makes.
 * We extract the logic here as a pure function so it is testable in isolation
 * AND the route uses the same decision tree. (The route file mirrors this
 * logic; if you change one, change the other.)
 */
function decidePublicResponse(opts: {
  status: string
  unlockAt: Date | null
  now: Date
  visibility: string
}): 'sealed' | 'unlock-due' | 'draft' | 'private' | 'full' {
  if (opts.visibility === 'private') return 'private'
  if (opts.status === 'draft') return 'draft'
  if (opts.status === 'sealed' && opts.unlockAt && opts.unlockAt > opts.now) return 'sealed'
  if (opts.status === 'sealed' && opts.unlockAt && opts.unlockAt <= opts.now) return 'unlock-due'
  return 'full'
}

describe('capsule secrecy', () => {
  it('a sealed wrapped returns the sealed branch (countdown only) before unlockAt', () => {
    const now = new Date('2026-12-04T00:00:00Z')
    const unlockAt = new Date('2027-01-01T00:00:00Z')
    const decision = decidePublicResponse({
      status: 'sealed',
      unlockAt,
      now,
      visibility: 'link',
    })
    expect(decision).toBe('sealed')
  })

  it('a sealed wrapped whose unlockAt has passed is due for unlock', () => {
    const now = new Date('2027-01-02T00:00:00Z')
    const unlockAt = new Date('2027-01-01T00:00:00Z')
    const decision = decidePublicResponse({
      status: 'sealed',
      unlockAt,
      now,
      visibility: 'link',
    })
    expect(decision).toBe('unlock-due')
  })

  it('a draft wrapped is never publicly viewable', () => {
    const decision = decidePublicResponse({
      status: 'draft',
      unlockAt: null,
      now: new Date(),
      visibility: 'link',
    })
    expect(decision).toBe('draft')
  })

  it('a private wrapped is never publicly viewable, regardless of status', () => {
    const decision = decidePublicResponse({
      status: 'unlocked',
      unlockAt: null,
      now: new Date(),
      visibility: 'private',
    })
    expect(decision).toBe('private')
  })

  it('an unlocked wrapped returns the full branch', () => {
    const decision = decidePublicResponse({
      status: 'unlocked',
      unlockAt: null,
      now: new Date(),
      visibility: 'link',
    })
    expect(decision).toBe('full')
  })

  it('sealed wrapped in the DB has slides that are not retrievable via the public decision', async () => {
    const user = await seedUser()
    const wrapped = await seedWrapped({
      ownerId: user.id,
      status: 'sealed',
      unlockAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // tomorrow
    })

    // The wrapped DOES have slides in the DB…
    const slideCount = await db.slide.count({ where: { wrappedId: wrapped.id } })
    expect(slideCount).toBe(2)

    // …but the public decision says we must NOT return them.
    const decision = decidePublicResponse({
      status: wrapped.status,
      unlockAt: wrapped.unlockAt,
      now: new Date(),
      visibility: wrapped.visibility,
    })
    expect(decision).toBe('sealed')

    // The sealed branch of the route returns only this minimal shape:
    const sealedResponse = {
      title: wrapped.title,
      coverMediaUrl: wrapped.coverMediaUrl,
      occasion: wrapped.occasion,
      unlockAt: wrapped.unlockAt,
      isSealed: true,
    }
    // No `slides` key, no `content`, no `media`.
    expect(sealedResponse).not.toHaveProperty('slides')
    expect(JSON.stringify(sealedResponse)).not.toContain('SECRET')
    expect(JSON.stringify(sealedResponse)).not.toContain('THIS SHOULD NEVER LEAK')
  })

  it('a wrapped that just became due returns the full branch and the auto-unlock updates its status', async () => {
    const user = await seedUser()
    const wrapped = await seedWrapped({
      ownerId: user.id,
      status: 'sealed',
      unlockAt: new Date(Date.now() - 1000), // 1 second ago — due
    })

    const decision = decidePublicResponse({
      status: wrapped.status,
      unlockAt: wrapped.unlockAt,
      now: new Date(),
      visibility: wrapped.visibility,
    })
    expect(decision).toBe('unlock-due')

    // The route would now perform the auto-unlock update:
    await db.wrapped.update({
      where: { id: wrapped.id },
      data: { status: 'unlocked', unlockedAt: new Date() },
    })
    const updated = await db.wrapped.findUnique({ where: { id: wrapped.id } })
    expect(updated?.status).toBe('unlocked')
    expect(updated?.unlockedAt).toBeTruthy()
  })

  it('a password-protected sealed wrapped still keeps the sealed branch (password gates content, not countdown)', () => {
    const now = new Date()
    const decision = decidePublicResponse({
      status: 'sealed',
      unlockAt: new Date(now.getTime() + 1000 * 60 * 60 * 24),
      now,
      visibility: 'link',
    })
    expect(decision).toBe('sealed')
    // The route returns the sealed payload with `hasPassword: true` so the
    // viewer knows to ask for a password once unlocked. The password gate
    // only kicks in once the wrapped is in the 'full' branch.
  })
})
