/**
 * Wrapped — seed script.
 *
 * Run with: `bun run db:seed`
 *
 * Creates a demo user, a "Year in Review" wrapped with the full default
 * slide sequence populated with sample content, and a sealed time-capsule
 * wrapped to demonstrate the countdown page.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { customAlphabet } from 'nanoid'

const db = new PrismaClient()

const slugGen = customAlphabet('0123456789ABCDEFGHJKMNPQRSTVWXYZabcdefghijkmnpqrstvxyz', 12)

async function main() {
  console.log('🌱 Seeding Wrapped…')

  // Demo user — password is "password12345"
  const passwordHash = await bcrypt.hash('password12345', 12)
  const user = await db.user.upsert({
    where: { email: 'demo@wrapped.app' },
    update: {},
    create: {
      email: 'demo@wrapped.app',
      name: 'Demo User',
      passwordHash,
    },
  })
  console.log(`  ✓ User: ${user.email} (password: password12345)`)

  // ─── Demo wrapped #1: Year in Review ───────────────────────────────
  const yearSlug = slugGen()
  const yearWrapped = await db.wrapped.create({
    data: {
      ownerId: user.id,
      title: 'My 2026, wrapped',
      occasion: 'year',
      templateId: 'year',
      themeJson: JSON.stringify({
        gradient: 'linear-gradient(135deg, #7C5CFF 0%, #FF5C8A 100%)',
        accent: '#FF5C8A',
        accent2: '#FFC857',
      }),
      status: 'unlocked',
      visibility: 'link',
      shareSlug: 'demo', // friendly slug for the landing page CTA
      coverMediaUrl: null,
      backgroundMusicUrl: null,
      slides: {
        create: [
          {
            order: 0,
            type: 'intro',
            contentJson: JSON.stringify({
              title: 'My 2026, wrapped',
              recipient: 'Future me',
              subtitle: 'A year I want to remember.',
            }),
            mediaJson: '[]',
          },
          {
            order: 1,
            type: 'stats',
            contentJson: JSON.stringify({
              stats: [
                { label: 'Trips taken', value: '5' },
                { label: 'Books finished', value: '14' },
                { label: 'Sunrises seen', value: '23' },
                { label: 'Times I laughed until I cried', value: '∞' },
              ],
            }),
            mediaJson: '[]',
          },
          {
            order: 2,
            type: 'topSongs',
            contentJson: JSON.stringify({
              songs: [
                { title: 'Essence', artist: 'Wizkid, Tems', embedUrl: '' },
                { title: 'Calm Down', artist: 'Rema, Selena Gomez', embedUrl: '' },
                { title: 'Unavailable', artist: 'Davido, Musa Keys', embedUrl: '' },
              ],
            }),
            mediaJson: '[]',
          },
          {
            order: 3,
            type: 'timeline',
            contentJson: JSON.stringify({
              items: [
                { date: 'March', title: 'Lagos, with friends', note: 'The traffic, the suya, the laughter.' },
                { date: 'June', title: 'Moved into a new place', note: 'First time living alone.' },
                { date: 'September', title: 'Started a new job', note: 'Scared. Excited. Both.' },
                { date: 'December', title: 'This wrapped', note: 'For you, from me.' },
              ],
            }),
            mediaJson: '[]',
          },
          {
            order: 4,
            type: 'letter',
            contentJson: JSON.stringify({
              body:
                'Dear 2026 me,\n\nYou survived more than you thought you could. ' +
                'You laughed harder than you remember. You showed up for the people who matter, ' +
                'and a few of them showed up for you in ways you will never forget.\n\n' +
                'Be kinder to yourself in 2027. Drink more water. Call your mother. ' +
                'Keep making things. Keep going.',
              signoff: 'Love,\nYou',
            }),
            mediaJson: '[]',
          },
          {
            order: 5,
            type: 'outro',
            contentJson: JSON.stringify({
              title: 'The end. Or the beginning.',
              message: 'Make your own wrapped →',
              cta: 'Make your own wrapped',
            }),
            mediaJson: '[]',
          },
        ],
      },
    },
  })
  console.log(`  ✓ Wrapped: "${yearWrapped.title}" → /w/${yearWrapped.shareSlug}`)

  // ─── Demo wrapped #2: Sealed time capsule ──────────────────────────
  const capsuleSlug = slugGen()
  const unlockAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7) // 7 days from now
  const capsule = await db.wrapped.create({
    data: {
      ownerId: user.id,
      title: 'A letter for next year',
      occasion: 'newYear',
      templateId: 'newYear',
      themeJson: JSON.stringify({
        gradient: 'linear-gradient(135deg, #0B1437 0%, #FFD680 100%)',
        accent: '#FFD680',
        accent2: '#7C5CFF',
        onGradientText: '#FFF8E7',
      }),
      status: 'sealed',
      unlockAt,
      visibility: 'link',
      shareSlug: capsuleSlug,
      slides: {
        create: [
          {
            order: 0,
            type: 'intro',
            contentJson: JSON.stringify({
              title: 'A letter for next year',
              recipient: 'You, in 2027',
              subtitle: 'Sealed until the time is right.',
            }),
            mediaJson: '[]',
          },
          {
            order: 1,
            type: 'letter',
            contentJson: JSON.stringify({
              body:
                'This is a letter I am writing to you in December 2026. ' +
                'You will read it when it unlocks. I hope you are well. ' +
                'I hope you are kind. I hope you are still here.',
              signoff: '— Past you',
            }),
            mediaJson: '[]',
          },
        ],
      },
    },
  })
  console.log(`  ✓ Capsule: "${capsule.title}" → /w/${capsule.shareSlug} (unlocks ${unlockAt.toISOString()})`)

  console.log('\n✅ Seed complete.')
  console.log('   Sign in as demo@wrapped.app / password12345')
  console.log(`   Demo wrapped: http://localhost:3000/w/${yearWrapped.shareSlug}`)
  console.log(`   Sealed capsule: http://localhost:3000/w/${capsule.shareSlug}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
