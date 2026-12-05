import { describe, it, expect } from 'vitest'
import { newShareSlug, newInviteToken } from './share'

describe('share slug generator', () => {
  it('produces a 12-character slug', () => {
    expect(newShareSlug()).toHaveLength(12)
  })

  it('produces unique slugs across many calls', () => {
    const slugs = new Set(Array.from({ length: 1000 }, () => newShareSlug()))
    expect(slugs.size).toBeGreaterThan(990) // extremely unlikely to collide
  })

  it('excludes ambiguous characters (I, L, O, U, 0 conflict)', () => {
    const ambiguous = ['I', 'L', 'O', 'U', 'l', 'o', 'u']
    for (let i = 0; i < 100; i++) {
      const slug = newShareSlug()
      for (const ch of ambiguous) {
        expect(slug).not.toContain(ch)
      }
    }
  })

  it('produces a 32-character invite token', () => {
    expect(newInviteToken()).toHaveLength(32)
  })

  it('produces unique invite tokens', () => {
    const tokens = new Set(Array.from({ length: 1000 }, () => newInviteToken()))
    expect(tokens.size).toBe(1000)
  })
})
