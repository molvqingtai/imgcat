/** Precache the app, including codecs that may first be used offline. */
declare const APP_ASSETS: string[]
declare const CACHE: string
const SHELL = [
  './',
  'manifest.webmanifest',
  'favicon.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  ...APP_ASSETS,
]

const sw = self as unknown as ServiceWorkerGlobalScope

sw.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => sw.skipWaiting()),
  )
})

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      const outdated = keys.filter((key) => /^(imgcat-|imgcap-v)/.test(key) && key !== CACHE)
      await Promise.all(outdated.map((key) => caches.delete(key)))
      await sw.clients.claim()
    })(),
  )
})

sw.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== sw.location.origin) return

  // Pick up new deployments online. Offline, use the document that belongs
  // to this worker's set of hashed assets.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async (error) => {
        const shell = await caches.match('./', { cacheName: CACHE, ignoreVary: true })
        if (!shell) throw error
        return shell
      }),
    )
    return
  }

  // Some servers return Vary: Origin. Precached local files are identical
  // whether a module or font was requested with crossorigin or without it.
  event.respondWith(
    caches
      .match(request, { cacheName: CACHE, ignoreVary: true })
      .then((file) => file ?? fetch(request)),
  )
})
