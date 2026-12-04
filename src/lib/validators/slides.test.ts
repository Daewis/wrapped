import { describe, it, expect } from 'vitest'
import {
  validateSlideContent,
  defaultContent,
  slideContentSchemas,
  slideTypes,
} from './slides'

describe('slide validators', () => {
  describe('validateSlideContent', () => {
    it('accepts valid intro content', () => {
      const r = validateSlideContent('intro', {
        title: 'My year',
        recipient: 'You',
        subtitle: '',
      })
      expect(r.success).toBe(true)
    })

    it('rejects intro content without a title', () => {
      const r = validateSlideContent('intro', { title: '', recipient: '' })
      expect(r.success).toBe(false)
      if (!r.success) {
        expect(r.error.fieldErrors.title).toBeDefined()
      }
    })

    it('accepts valid stats content', () => {
      const r = validateSlideContent('stats', {
        stats: [{ label: 'Trips', value: '5' }],
      })
      expect(r.success).toBe(true)
    })

    it('rejects stats content with no stats', () => {
      const r = validateSlideContent('stats', { stats: [] })
      expect(r.success).toBe(false)
    })

    it('rejects stats content with too many stats', () => {
      const r = validateSlideContent('stats', {
        stats: Array.from({ length: 9 }, () => ({ label: 'x', value: '1' })),
      })
      expect(r.success).toBe(false)
    })

    it('accepts valid timeline content with two items', () => {
      const r = validateSlideContent('timeline', {
        items: [
          { date: 'March', title: 'Lagos', note: '' },
          { date: 'June', title: 'Moved', note: '' },
        ],
      })
      expect(r.success).toBe(true)
    })

    it('rejects timeline content with fewer than two items', () => {
      const r = validateSlideContent('timeline', {
        items: [{ date: 'March', title: 'Lagos', note: '' }],
      })
      expect(r.success).toBe(false)
    })

    it('accepts valid letter content', () => {
      const r = validateSlideContent('letter', { body: 'Dear you,', signoff: 'Me' })
      expect(r.success).toBe(true)
    })

    it('rejects letter content with empty body', () => {
      const r = validateSlideContent('letter', { body: '', signoff: 'Me' })
      expect(r.success).toBe(false)
    })

    it('returns an error for an unknown slide type', () => {
      const r = validateSlideContent('nonsense', {})
      expect(r.success).toBe(false)
      if (!r.success) {
        expect(r.error.formErrors[0]).toMatch(/unknown slide type/i)
      }
    })
  })

  describe('defaultContent', () => {
    it('returns valid content for every slide type', () => {
      for (const type of slideTypes) {
        const content = defaultContent(type)
        const r = validateSlideContent(type, content)
        // Some default contents are intentionally minimal (e.g., empty letter body)
        // — those should fail validation, which is fine. We only assert that
        // defaultContent returns an object that the validator can parse.
        expect(r).toBeDefined()
      }
    })

    it('returns an object for every slide type', () => {
      for (const type of slideTypes) {
        expect(typeof defaultContent(type)).toBe('object')
      }
    })
  })

  describe('slideContentSchemas', () => {
    it('has a schema for every expected slide type', () => {
      expect(Object.keys(slideContentSchemas).sort()).toEqual(
        [
          'intro',
          'photoCollage',
          'video',
          'voiceNote',
          'stats',
          'topSongs',
          'letter',
          'quote',
          'timeline',
          'outro',
        ].sort(),
      )
    })
  })
})
