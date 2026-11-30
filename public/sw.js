// Keeps the app shell cached so it opens with no network. API calls are never cached.
const CACHE = 'vaani-v1'

// Cache the page, its script and style, and the fonts the style sheet points to.
async function precache() {
  const cache = await caches.open(CACHE)
  const page = await fetch('/', { cache: 'no-cache' })
  await cache.put('/', page.clone())
  const html = await page.text()
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  await cache.addAll([...assets, '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/pcm-worklet.js', '/sample.jpg'])
  for (const css of assets.filter((a) => a.endsWith('.css'))) {
    const text = await (await cache.match(css)).text()
    const fonts = [...text.matchAll(/url\(["']?(\/assets\/[^)"']+\.woff2)["']?\)/g)].map((m) => m[1])
    await cache.addAll([...new Set(fonts)])
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache())
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return

  // Page: network first, so a new version shows at once. Cached page when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('/', copy))
          return res
        })
        .catch(() => caches.match('/')),
    )
    return
  }

  // Scripts, styles, fonts, icons: cache first. File names carry a hash, so they never go stale.
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return res
        }),
    ),
  )
})
