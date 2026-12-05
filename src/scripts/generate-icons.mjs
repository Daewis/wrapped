/**
 * Wrapped — PWA icon generator.
 *
 * Generates 192x192, 512x512, and 512x512 maskable PNG icons from a brand
 * SVG. The maskable icon has extra padding (safe zone) so the logo survives
 * Android's circular/squircle masks.
 *
 * Run with: `bun run src/scripts/generate-icons.mjs`
 */
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '..', '..', 'public', 'icons')
mkdirSync(outDir, { recursive: true })

// Brand gradient + gift mark, rendered at high resolution then downscaled.
// 1024 source → 512 and 192 outputs keep detail crisp.
const SIZE = 1024
const logoSvg = (padding = 0) => {
  const inset = padding * SIZE
  const logoSize = SIZE - inset * 2
  const center = SIZE / 2
  const top = inset + logoSize * 0.18
  const boxY = inset + logoSize * 0.42
  const boxH = logoSize * 0.42
  const boxW = logoSize * 0.66
  const boxX = center - boxW / 2
  const ribbonW = logoSize * 0.10
  const ribbonH = boxH
  const ribbonH2 = logoSize * 0.085
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="${SIZE}" y2="${SIZE}" gradientUnits="userSpaceOnUse">
      <stop stop-color="#7C5CFF"/>
      <stop offset="1" stop-color="#FF5C8A"/>
    </linearGradient>
    <linearGradient id="logo" x1="0" y1="0" x2="${SIZE}" y2="${SIZE}" gradientUnits="userSpaceOnUse">
      <stop stop-color="#7C5CFF"/>
      <stop offset="1" stop-color="#FF5C8A"/>
    </linearGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#bg)"/>
  <!-- Ribbon loop -->
  <path d="M ${center} ${top}
           c ${-logoSize*0.06} ${-logoSize*0.10} ${-logoSize*0.24} ${-logoSize*0.10} ${-logoSize*0.24} ${logoSize*0.03}
           0 ${logoSize*0.07} ${logoSize*0.07} ${logoSize*0.14} ${logoSize*0.24} ${logoSize*0.17}
           ${logoSize*0.17} ${-logoSize*0.03} ${logoSize*0.24} ${-logoSize*0.10} ${logoSize*0.24} ${-logoSize*0.17}
           0 ${-logoSize*0.13} ${-logoSize*0.18} ${-logoSize*0.13} ${-logoSize*0.24} ${-logoSize*0.03} Z"
        fill="white" opacity="0.95"/>
  <!-- Box -->
  <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="${logoSize*0.06}" fill="white" opacity="0.95"/>
  <!-- Ribbon vertical -->
  <rect x="${center - ribbonW/2}" y="${boxY}" width="${ribbonW}" height="${ribbonH}" fill="#7C5CFF" opacity="0.85"/>
  <!-- Ribbon horizontal -->
  <rect x="${boxX}" y="${boxY + boxH/2 - ribbonH2/2}" width="${boxW}" height="${ribbonH2}" fill="#7C5CFF" opacity="0.85"/>
</svg>`
}

async function generate() {
  // Standard icons (logo fills the frame)
  const standardSvg = logoSvg(0)
  for (const size of [192, 512]) {
    await sharp(Buffer.from(standardSvg))
      .resize(size, size)
      .png()
      .toFile(join(outDir, `icon-${size}.png`))
    console.log(`✓ icon-${size}.png`)
  }

  // Maskable icon (20% padding for Android safe zone)
  const maskableSvg = logoSvg(0.18)
  await sharp(Buffer.from(maskableSvg))
    .resize(512, 512)
    .png()
    .toFile(join(outDir, 'maskable-512.png'))
  console.log('✓ maskable-512.png')

  // Apple touch icon (180, no transparency, full bleed)
  await sharp(Buffer.from(standardSvg))
    .resize(180, 180)
    .png()
    .toFile(join(outDir, 'apple-touch-icon.png'))
  console.log('✓ apple-touch-icon.png')

  // Favicon (32x32, simple)
  await sharp(Buffer.from(standardSvg))
    .resize(32, 32)
    .png()
    .toFile(join(outDir, 'favicon-32.png'))
  console.log('✓ favicon-32.png')

  // Also write an SVG favicon (crisp at any size)
  writeFileSync(
    join(outDir, 'favicon.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
      <stop stop-color="#7C5CFF"/>
      <stop offset="1" stop-color="#FF5C8A"/>
    </linearGradient>
  </defs>
  <rect width="32" height="32" rx="7" fill="url(#g)"/>
  <path d="M16 7c-2-3-7-3-7 1 0 2 2 4 7 5 5-1 7-3 7-5 0-4-5-4-7-1Z" fill="white" opacity="0.95"/>
  <rect x="6" y="14" width="20" height="13" rx="2" fill="white" opacity="0.95"/>
  <rect x="14.5" y="14" width="3" height="13" fill="#7C5CFF" opacity="0.85"/>
  <rect x="6" y="18.5" width="20" height="2.5" fill="#7C5CFF" opacity="0.85"/>
</svg>`
  )
  console.log('✓ favicon.svg')
}

generate().catch((e) => {
  console.error(e)
  process.exit(1)
})
