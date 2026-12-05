/**
 * Occasion templates.
 *
 * Each template defines: id, name, blurb, theme (gradient pair + accent),
 * default slide order, and writing prompts. Adding a new occasion is just
 * adding a new file here and registering it in the index.
 */
import type { SlideType } from '@/lib/validators/slides'

export type OccasionTheme = {
  /** CSS gradient applied to the slide background. */
  gradient: string
  /** Hex color used for accents and the progress bar. */
  accent: string
  /** Secondary accent (CTAs, highlights). */
  accent2: string
  /** Optional override of the body text color on gradient slides. */
  onGradientText?: string
}

export type OccasionTemplate = {
  id: string
  name: string
  blurb: string
  /** Default slide-type sequence the editor pre-populates. */
  defaultSlides: SlideType[]
  theme: OccasionTheme
  /** Writing prompts surfaced in the editor to help users start. */
  prompts: string[]
  /** Emoji used in the picker card. */
  emoji: string
}

export const yearTemplate: OccasionTemplate = {
  id: 'year',
  name: 'Year in Review',
  blurb: 'Twelve months, distilled.',
  emoji: '✨',
  defaultSlides: ['intro', 'stats', 'photoCollage', 'topSongs', 'timeline', 'letter', 'outro'],
  theme: {
    gradient: 'linear-gradient(135deg, #7C5CFF 0%, #FF5C8A 100%)',
    accent: '#FF5C8A',
    accent2: '#FFC857',
  },
  prompts: [
    'What made you laugh the hardest this year?',
    'Where did you go that you never want to forget?',
    'Who showed up for you when it mattered?',
    'What surprised you about yourself?',
    'What song will always remind you of this year?',
  ],
}

export const christmasTemplate: OccasionTemplate = {
  id: 'christmas',
  name: 'Christmas',
  blurb: 'For the people you love most.',
  emoji: '🎄',
  defaultSlides: ['intro', 'photoCollage', 'letter', 'quote', 'outro'],
  theme: {
    gradient: 'linear-gradient(135deg, #0F4D2A 0%, #B91C1C 100%)',
    accent: '#FFC857',
    accent2: '#FFFFFF',
    onGradientText: '#FFF8E7',
  },
  prompts: [
    'What is your favourite memory from Christmases past?',
    'Who do you wish you could be with this year?',
    'What gift do you most want to give?',
    'What does this season mean to you?',
  ],
}

export const newYearTemplate: OccasionTemplate = {
  id: 'newYear',
  name: 'New Year',
  blurb: 'Hello, new beginnings.',
  emoji: '🎆',
  defaultSlides: ['intro', 'stats', 'timeline', 'quote', 'letter', 'outro'],
  theme: {
    gradient: 'linear-gradient(135deg, #0B1437 0%, #FFD680 100%)',
    accent: '#FFD680',
    accent2: '#7C5CFF',
    onGradientText: '#FFF8E7',
  },
  prompts: [
    'What are you leaving behind?',
    'What are you walking toward?',
    'What is one small thing you want more of?',
    'Who do you want to be by next December?',
  ],
}

export const birthdayTemplate: OccasionTemplate = {
  id: 'birthday',
  name: 'Birthday',
  blurb: 'Make them feel famous.',
  emoji: '🎂',
  defaultSlides: ['intro', 'photoCollage', 'topSongs', 'letter', 'outro'],
  theme: {
    gradient: 'linear-gradient(135deg, #FF8A5C 0%, #FFD56B 50%, #4FD1C5 100%)',
    accent: '#FF5C8A',
    accent2: '#4FD1C5',
    onGradientText: '#2A1F3D',
  },
  prompts: [
    'What do you love most about them?',
    'What is your funniest memory together?',
    'What do you hope this year brings them?',
    'What song is theirs?',
  ],
}

export const anniversaryTemplate: OccasionTemplate = {
  id: 'anniversary',
  name: 'Anniversary',
  blurb: 'Tell the story of us.',
  emoji: '💞',
  defaultSlides: ['intro', 'photoCollage', 'timeline', 'letter', 'outro'],
  theme: {
    gradient: 'linear-gradient(135deg, #F5A0A0 0%, #FFE3E3 50%, #FFF7ED 100%)',
    accent: '#E03A6E',
    accent2: '#C68A1A',
    onGradientText: '#3D1F2A',
  },
  prompts: [
    'What did you first notice about them?',
    'What is your favourite thing about us?',
    'Where do you want to be next year?',
    'What song is ours?',
  ],
}

export const graduationTemplate: OccasionTemplate = {
  id: 'graduation',
  name: 'Graduation',
  blurb: 'Cap off the chapter.',
  emoji: '🎓',
  defaultSlides: ['intro', 'photoCollage', 'timeline', 'quote', 'letter', 'outro'],
  theme: {
    gradient: 'linear-gradient(135deg, #0E2A47 0%, #C9A227 100%)',
    accent: '#FFD56B',
    accent2: '#7C5CFF',
    onGradientText: '#FFF8E7',
  },
  prompts: [
    'What did you survive to get here?',
    'Who helped you most?',
    'What are you most proud of?',
    'Where do you want to go next?',
  ],
}

export const customTemplate: OccasionTemplate = {
  id: 'custom',
  name: 'Custom',
  blurb: 'A blank canvas. Make it yours.',
  emoji: '🎨',
  defaultSlides: ['intro', 'photoCollage', 'outro'],
  theme: {
    gradient: 'linear-gradient(135deg, #7C5CFF 0%, #FF5C8A 100%)',
    accent: '#FF5C8A',
    accent2: '#FFC857',
  },
  prompts: [
    'Who is this for?',
    'What do you want them to feel?',
    'What moment do you keep coming back to?',
  ],
}

export const templates: Record<string, OccasionTemplate> = {
  year: yearTemplate,
  christmas: christmasTemplate,
  newYear: newYearTemplate,
  birthday: birthdayTemplate,
  anniversary: anniversaryTemplate,
  graduation: graduationTemplate,
  custom: customTemplate,
}

export const templateList: OccasionTemplate[] = [
  yearTemplate,
  christmasTemplate,
  newYearTemplate,
  birthdayTemplate,
  anniversaryTemplate,
  graduationTemplate,
  customTemplate,
]

export function getTemplate(id: string): OccasionTemplate {
  return templates[id] ?? customTemplate
}
