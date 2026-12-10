/**
 * Service worker — yalnızca PWA kurulabilirliği ve uygulama kabuğu önbelleği.
 *
 * Kasıtlı olarak BASİT tutuldu:
 *  - /api istekleri ASLA önbelleklenmez (veri her zaman taze olmalı).
 *  - Yalnızca hash'li build varlıkları (/assets/) ve Cesium statikleri
 *    (/cesiumStatic/) önbelleklenir; bunların adları içerikle değişir.
 *  - Sayfa gezinmelerinde ağ öncelikli; çevrimdışıysa son index.html.
 *
 * ARKA PLAN PUSH (Faz 5b):
 *  - Sunucu (Cloudflare Cron) şifreli push mesajı gönderir.
 *  - Burada `push` olayı dinlenir ve bildirim gösterilir.
 *  - Tarayıcı kapalıyken de çalışır (işletim sistemi SW'yi uyandırır).
 */

const VERSION = 'v1'
const SHELL_CACHE = `globe-shell-${VERSION}`
const ASSET_CACHE = `globe-assets-${VERSION}`

const BASE = self.registration.scope

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll([BASE, `${BASE}index.html`, `${BASE}manifest.webmanifest`]))
      .catch(() => {
        /* Kabuk önbelleği kurulamazsa SW yine de kurulsun. */
      })
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== ASSET_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  let url
  try {
    url = new URL(request.url)
  } catch {
    return
  }

  // Başka kaynak (Worker API, harita karoları) — SW karışmasın.
  if (url.origin !== self.location.origin) return
  // API yanıtları asla önbelleğe alınmaz.
  if (url.pathname.includes('/api/')) return

  // Sayfa gezinmesi: ağ öncelikli, çevrimdışıysa kabuk.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches
            .open(SHELL_CACHE)
            .then((cache) => cache.put(`${BASE}index.html`, copy))
            .catch(() => {})
          return response
        })
        .catch(() => caches.match(`${BASE}index.html`).then((hit) => hit ?? Response.error())),
    )
    return
  }

  // Yalnızca içeriğe göre adlandırılmış varlıklar: önbellek öncelikli.
  const isHashedAsset =
    url.pathname.includes('/assets/') || url.pathname.includes('/cesiumStatic/')
  if (!isHashedAsset) return

  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ??
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches
              .open(ASSET_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => {})
          }
          return response
        }),
    ),
  )
})

/* ---------- Arka plan push (Faz 5b) ---------- */

self.addEventListener('push', (event) => {
  // Sunucu JSON g�nderir: { title, body, tag, url }
  let data = { title: 'Interactive Globe', body: '', tag: 'globe-watch', url: './' }
  try {
    if (event.data) data = { ...data, ...event.data.json() }
  } catch {
    // G�vde JSON de�ilse (beklenmez) varsay�lanla devam et.
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      tag: data.tag,
      icon: BASE + 'icon-192.png',
      badge: BASE + 'icon-192.png',
      data: { url: data.url },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url ?? './', self.registration.scope).href

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      // Uygulama zaten a��ksa onu �ne getir.
      for (const client of clients) {
        if (client.url === target && 'focus' in client) return client.focus()
      }
      return self.clients.openWindow(target)
    }),
  )
})