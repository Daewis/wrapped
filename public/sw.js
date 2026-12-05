/**
 * Wrapped — service worker.
 *
 * Strategy:
 *   - Precache the app shell (HTML, JS, CSS, fonts, icons) on install.
 *   - For navigation requests: network-first, fall back to cached shell
 *     (so the viewer works on flaky networks — important for the Nigerian /
 *     African mobile audience the spec calls out).
 *   - For static assets (JS/CSS/icons): stale-while-revalidate.
 *   - For Cloudinary media: cache-first with a long TTL, since publicIds are
 *     immutable (each upload gets a unique timestamped path).
 *   - For API calls: network-only (we never want stale wrapped data).
 *
 * No external dependencies — written in vanilla SW API so it works in any
 * browser that supports service workers, and stays small.
 */

const VERSION = 'v1.0.0'
const SHELL_CACHE = `wrapped-shell-${VERSION}`
const ASSET_CACHE = `wrapped-assets-${VERSION}`
const MEDIA_CACHE = `wrapped-media-${VERSION}`
const OFFLINE_URL = '/offline'

// App-shell routes that should always be available offline.
const SHELL_URLS = [
  '/',
  '/dashboard',
  '/create',
  '/login',
  '/register',
  '/offline',
  '/manifest.json',
  '/icons/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE)
      // Add individually so one failure doesn't abort the whole install.
      await Promise.all(
        SHELL_URLS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => {}),
        ),
      )
      self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((k) => ![SHELL_CACHE, ASSET_CACHE, MEDIA_CACHE].includes(k))
          .map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)

  // Only handle GET — never intercept POST/PUT/DELETE.
  if (req.method !== 'GET') return

  // Same-origin navigation → network-first, fall back to cached shell.
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(networkFirstNavigation(req))
    return
  }

  // Cloudinary media → cache-first with TTL.
  if (isCloudinary(url)) {
    event.respondWith(cacheFirstWithTtl(req, MEDIA_CACHE, 30 * 24 * 60 * 60 * 1000))
    return
  }

  // Same-origin static assets → stale-while-revalidate.
  if (url.origin === self.location.origin) {
    const isStatic =
      /\/_next\/static\//.test(url.pathname) ||
      /\.(?:js|css|woff2?|ttf|otf|png|jpg|jpeg|webp|avif|gif|svg|ico)$/.test(
        url.pathname,
      )
    if (isStatic) {
      event.respondWith(staleWhileRevalidate(req, ASSET_CACHE))
      return
    }
    // Same-origin API → network-only (don't cache wrapped data).
    if (url.pathname.startsWith('/api/')) return
  }

  // Cross-origin (Google Fonts, etc.) → stale-while-revalidate.
  event.respondWith(staleWhileRevalidate(req, ASSET_CACHE))
})

async function networkFirstNavigation(req) {
  try {
    const fresh = await fetch(req)
    // Cache successful navigations so they're available offline.
    if (fresh.ok) {
      const cache = await caches.open(SHELL_CACHE)
      cache.put(req, fresh.clone())
    }
    return fresh
  } catch {
    const cached = await caches.match(req)
    if (cached) return cached
    const shell = await caches.match('/')
    if (shell) return shell
    // Last resort: offline page.
    return caches.match(OFFLINE_URL)
  }
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(req)
  const network = fetch(req)
    .then((res) => {
      if (res && res.ok) cache.put(req, res.clone())
      return res
    })
    .catch(() => cached)
  return cached || network
}

async function cacheFirstWithTtl(req, cacheName, ttlMs) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(req)
  if (cached) {
    const date = cached.headers.get('date')
    if (date) {
      const age = Date.now() - new Date(date).getTime()
      if (age < ttlMs) return cached
    }
  }
  try {
    const fresh = await fetch(req)
    if (fresh.ok) cache.put(req, fresh.clone())
    return fresh
  } catch {
    return cached || Response.error()
  }
}

function isCloudinary(url) {
  return (
    url.hostname === 'res.cloudinary.com' ||
    url.hostname === 'api.cloudinary.com'
  )
}

// Allow the page to trigger an immediate update.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})
