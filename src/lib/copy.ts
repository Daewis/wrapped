/**
 * Wrapped — central copy file.
 *
 * Warm, personal, a little playful. Short sentences. Celebrate the user.
 * Structured so it can be ported to an i18n JSON later without rewriting
 * component code — every key is referenced by dotted path from components.
 */

export const copy = {
  brand: {
    name: 'Wrapped',
    tagline: 'Make someone feel something in 60 seconds.',
  },

  landing: {
    hero: {
      eyebrow: 'A gift, unwrapped.',
      title: 'Turn your year into a story.',
      subtitle:
        'Photos, videos, music, voice notes, and words — stitched into a beautiful story-style experience. Send it through a link. Watch them smile.',
      ctaPrimary: 'Start your wrapped',
      ctaSecondary: 'See a demo',
      reassurance: 'Free to start. No credit card. Takes about 5 minutes.',
    },
    occasions: {
      title: 'For every moment that matters.',
      subtitle: 'Pick a template. We will guide you the rest of the way.',
      items: [
        { name: 'Year in Review', blurb: 'Twelve months, distilled.' },
        { name: 'Christmas', blurb: 'For the people you love most.' },
        { name: 'New Year', blurb: 'Hello, new beginnings.' },
        { name: 'Birthday', blurb: 'Make them feel famous.' },
        { name: 'Anniversary', blurb: 'Tell the story of us.' },
        { name: 'Graduation', blurb: 'Cap off the chapter.' },
      ],
    },
    capsule: {
      title: 'Seal it. Reveal it later.',
      subtitle:
        'Pick a date. We will keep every slide secret until then. The countdown page builds anticipation; the unlock email delivers the moment.',
      cta: 'Try a time capsule',
    },
    collaborate: {
      title: 'Bring the whole group in.',
      subtitle:
        'Send an invite link. Friends and family add their own photos and words — no account needed. Everything stays hidden until the reveal.',
      cta: 'Start a group wrapped',
    },
    footer: {
      tagline: 'Made with care, for the people you care about.',
      privacy: 'Your data stays yours. Delete anytime.',
    },
  },

  auth: {
    login: {
      title: 'Welcome back.',
      subtitle: 'Let’s pick up where you left off.',
      emailLabel: 'Email',
      passwordLabel: 'Password',
      submit: 'Sign in',
      forgot: 'Forgot password?',
      noAccount: 'New here?',
      register: 'Make your first wrapped',
      error: 'That email or password did not match. Try again?',
    },
    register: {
      title: 'Make your first wrapped.',
      subtitle: 'Takes about 30 seconds to set up.',
      nameLabel: 'Your name',
      emailLabel: 'Email',
      passwordLabel: 'Password',
      passwordHint: 'At least 8 characters. We hash it with bcrypt — we never see it.',
      submit: 'Create account',
      hasAccount: 'Already have one?',
      login: 'Sign in',
      error: 'Could not create the account. Try a different email?',
    },
  },

  dashboard: {
    title: 'Your wrappeds',
    subtitle: 'Each one is a story you made for someone.',
    create: 'New wrapped',
    empty: {
      title: 'No wrappeds yet.',
      subtitle: 'Your first one is about five minutes away. Pick an occasion and we will guide you through it.',
      cta: 'Make your first wrapped',
    },
    card: {
      sealed: 'Sealed — unlocks {date}',
      draft: 'Draft — last edited {date}',
      unlocked: 'Unlocked {date}',
      continue: 'Keep editing',
      view: 'View',
      share: 'Share',
    },
  },

  create: {
    title: 'What are we making?',
    subtitle: 'Pick an occasion. We will spin up the right template and prompts.',
    customLabel: 'Or start from scratch',
    customBlurb: 'A blank canvas. Add slides however you like.',
    cta: 'Start this one',
    back: 'Back',
  },

  editor: {
    title: 'Editing',
    saved: 'Saved',
    saving: 'Saving…',
    saveFailed: 'Could not save. Try again?',
    addSlide: 'Add a slide',
    preview: 'Preview',
    share: 'Share',
    deleteWrapped: 'Delete this wrapped',
    deleteConfirm: 'This permanently deletes the wrapped and all its slides. This cannot be undone.',
    slidesEmpty: 'No slides yet. Add one to get started.',
    reorderHint: 'Drag to reorder. Click to edit.',
    fields: {
      title: 'Title',
      recipient: 'Recipient name',
      coverImage: 'Cover image',
      caption: 'Caption',
      letter: 'Your letter',
      quote: 'Quote',
      author: 'Author',
      items: 'Items',
      music: 'Background music (Spotify or YouTube link)',
      duration: 'Duration (seconds)',
    },
    add: {
      intro: 'Intro',
      photoCollage: 'Photo collage',
      video: 'Video',
      voiceNote: 'Voice note',
      stats: 'Year in numbers',
      topSongs: 'Top songs',
      letter: 'Letter',
      quote: 'Quote',
      timeline: 'Timeline',
      outro: 'Outro',
    },
    deleteSlide: 'Delete slide',
    deleteSlideConfirm: 'Remove this slide?',
  },

  upload: {
    title: 'Upload',
    button: 'Choose file',
    dragging: 'Drop to upload',
    compressing: 'Compressing…',
    uploading: 'Uploading… {percent}%',
    success: 'Uploaded',
    failed: 'Upload failed. Try again?',
    retry: 'Retry',
    remove: 'Remove',
    tooLarge: 'That file is too large. Max {size}.',
    wrongType: 'That file type is not supported.',
    altText: 'Add a description (for screen readers)',
  },

  viewer: {
    tap: 'Tap right or left to move',
    hold: 'Hold to pause',
    swipeDown: 'Swipe down to exit',
    muted: 'Tap to unmute',
    start: 'Start',
    again: 'Watch again',
    share: 'Share this wrapped',
    sealed: {
      title: 'Something beautiful is on the way.',
      subtitle: 'This wrapped is sealed until:',
      cta: 'I will be back.',
      ownerNote: 'You are seeing this because you opened your own sealed wrapped. Recipients see only the countdown.',
    },
  },

  share: {
    title: 'Share your wrapped',
    subtitle: 'Send it to the people who matter.',
    copyLink: 'Copy link',
    copied: 'Link copied',
    whatsapp: 'Send on WhatsApp',
    email: 'Send by email',
    passwordProtect: 'Protect with a password',
    visibility: 'Who can see it?',
    visibilityOptions: {
      private: 'Only you',
      link: 'Anyone with the link',
      public: 'Anyone on Wrapped',
    },
  },

  toast: {
    saved: 'Saved',
    created: 'Wrapped created',
    deleted: 'Deleted',
    uploaded: 'Uploaded',
    error: 'Something went wrong. Try again?',
    signedOut: 'Signed out',
    signedIn: 'Welcome back',
    welcome: 'Welcome to Wrapped',
  },

  errors: {
    generic: 'Something went wrong on our end. Try again in a moment?',
    notFound: 'We could not find that.',
    unauthorized: 'You need to sign in first.',
    forbidden: 'You cannot do that.',
    notReady: 'This wrapped is not ready yet.',
    rateLimited: 'Slow down a little. Try again in a moment.',
  },

  empty: {
    generic: 'Nothing here yet.',
    genericSubtitle: 'Once there is, it will show up here.',
  },

  notFound: {
    title: 'Lost in the wrapping.',
    subtitle: 'That page does not exist. Let’s get you back.',
    cta: 'Back home',
  },

  occasions: {
    year: {
      prompts: [
        'What made you laugh the hardest this year?',
        'Where did you go that you never want to forget?',
        'Who showed up for you when it mattered?',
        'What surprised you about yourself?',
        'What song will always remind you of this year?',
      ],
    },
    christmas: {
      prompts: [
        'What is your favourite memory from Christmases past?',
        'Who do you wish you could be with this year?',
        'What gift do you most want to give?',
        'What does this season mean to you?',
      ],
    },
    newYear: {
      prompts: [
        'What are you leaving behind?',
        'What are you walking toward?',
        'What is one small thing you want more of?',
        'Who do you want to be by next December?',
      ],
    },
    birthday: {
      prompts: [
        'What do you love most about them?',
        'What is your funniest memory together?',
        'What do you hope this year brings them?',
        'What song is theirs?',
      ],
    },
    anniversary: {
      prompts: [
        'What did you first notice about them?',
        'What is your favourite thing about us?',
        'Where do you want to be next year?',
        'What song is ours?',
      ],
    },
    graduation: {
      prompts: [
        'What did you survive to get here?',
        'Who helped you most?',
        'What are you most proud of?',
        'Where do you want to go next?',
      ],
    },
  },
} as const

export type Copy = typeof copy
