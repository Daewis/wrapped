'use client'

/**
 * Photo collage slide.
 *
 * Renders `slide.media` images in one of three layouts from `content.layout`:
 *  - `'grid'`: 2-col responsive grid (1 col on mobile)
 *  - `'stacked'`: vertical stack of full-width images
 *  - `'single'`: one large image
 *
 * Captions from `content.captions` are index-aligned with media. Each image
 * animates in with a Framer Motion stagger.
 */

import { motion, useReducedMotion, type Variants } from 'framer-motion'
import type { SlideContent } from '@/lib/validators/slides'
import { cn } from '@/lib/utils'
import type { SlideComponentProps } from './index'

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08 },
  },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: 'easeOut' },
  },
}

export function PhotoCollageSlide({ slide, theme }: SlideComponentProps) {
  const reduceMotion = useReducedMotion()
  const content = slide.content as SlideContent<'photoCollage'>
  const images = slide.media.filter((m) => m.type === 'image')
  const layout = content.layout ?? 'grid'

  const onGradient = theme.onGradientText ?? '#FFFFFF'

  return (
    <section
      className="w-full h-full overflow-y-auto scroll-none px-4 py-8 sm:px-8 sm:py-12"
      style={{ background: theme.gradient, color: onGradient }}
      aria-label="Photo collage slide"
    >
      <motion.div
        variants={containerVariants}
        initial={reduceMotion ? false : 'hidden'}
        animate="show"
        className={cn(
          'mx-auto w-full max-w-4xl',
          layout === 'grid' && 'grid grid-cols-1 sm:grid-cols-2 gap-4',
          layout === 'stacked' && 'flex flex-col gap-4',
          layout === 'single' && 'flex flex-col gap-4',
        )}
      >
        {images.length === 0 ? (
          <p className="opacity-70 text-sm text-center py-12">
            Add photos to fill this slide.
          </p>
        ) : null}

        {images.map((m, i) => {
          const caption = content.captions?.[i] ?? ''
          return (
            <motion.figure
              key={m.publicId ?? i}
              variants={itemVariants}
              className={cn(
                'relative overflow-hidden rounded-2xl bg-black/10',
                layout === 'single' && 'aspect-[4/5] sm:aspect-video',
                layout === 'stacked' && 'aspect-video',
                layout === 'grid' && 'aspect-square',
              )}
            >
              <img
                src={m.url}
                alt={m.altText ?? caption ?? ''}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover"
              />
              {caption ? (
                <figcaption
                  className="absolute bottom-0 left-0 right-0 px-4 py-3 text-sm font-medium"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(0,0,0,0.65), transparent)',
                  }}
                >
                  {caption}
                </figcaption>
              ) : null}
            </motion.figure>
          )
        })}
      </motion.div>
    </section>
  )
}
