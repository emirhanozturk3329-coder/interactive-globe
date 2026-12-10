/**
 * Web Push aboneliği — istemci tarafı.
 *
 * Akış:
 *  1. Tarayıcı bildirim izni istenir (Notification.requestPermission).
 *  2. Service worker'a kaydolur, `pushManager.subscribe()` çağrılır.
 *  3. Abonelik + mevcut kurallar sunucuya POST /api/push/subscribe ile gönderilir.
 *  4. Sunucu Cloudflare Cron ile depremleri kontrol edip push gönderir.
 *
 * Kısıtlar (dürüstçe):
 *  - HTTPS gerekir (localhost istisna).
 *  - iOS Safari'de push yalnızca "Ana Ekrana Ekle" sonrası çalışır.
 *  - Kurallar değiştiğinde aboneliğin sunucudaki kopyası güncellenmelidir.
 */

const VAPID_KEY_ENDPOINT = '/api/push/key'
const SUBSCRIBE_ENDPOINT = '/api/push/subscribe'
const UNSUBSCRIBE_ENDPOINT = '/api/push/unsubscribe'

export type PushStatus =
  | 'unsupported'
  | 'denied'
  | 'not-subscribed'
  | 'subscribed'
  | 'working'
  | 'error'

function apiBase(): string {
  return import.meta.env.VITE_API_BASE ?? ''
}

/** base64url VAPID anahtarını Uint8Array'e çevirir (pushManager bunu ister). */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

export function pushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

/** Mevcut aboneliği döndürür (yoksa null). */
export async function getExistingSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg) return null
  return reg.pushManager.getSubscription()
}

async function fetchVapidKey(): Promise<string> {
  const res = await fetch(`${apiBase()}${VAPID_KEY_ENDPOINT}`)
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error?.message ?? `VAPID anahtarı alınamadı (HTTP ${res.status})`)
  }
  const body = (await res.json()) as { data: { publicKey: string } }
  return body.data.publicKey
}

export type SubscribeOptions = {
  rules: { region: string; minMag: number }[]
  lang: 'tr' | 'en'
}

/** Abone olur ve sunucuya kaydeder. */
export async function subscribe(opts: SubscribeOptions): Promise<void> {
  if (!pushSupported()) throw new Error('unsupported')

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('denied')

  const reg =
    (await navigator.serviceWorker.getRegistration()) ??
    (await navigator.serviceWorker.ready)

  const publicKey = await fetchVapidKey()

  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
    }))

  await postSubscription(sub, opts)
}

/** Sunucudaki aboneliği günceller (kural/dil değişince). */
export async function updateSubscription(opts: SubscribeOptions): Promise<void> {
  if (!pushSupported()) return
  const sub = await getExistingSubscription()
  if (!sub) return
  await postSubscription(sub, opts)
}

async function postSubscription(sub: PushSubscription, opts: SubscribeOptions): Promise<void> {
  const json = sub.toJSON()
  const body = {
    endpoint: sub.endpoint,
    keys: {
      p256dh: json.keys?.p256dh ?? '',
      auth: json.keys?.auth ?? '',
    },
    rules: opts.rules,
    lang: opts.lang,
    createdAt: Date.now(),
  }

  const res = await fetch(`${apiBase()}${SUBSCRIBE_ENDPOINT}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => null)
    throw new Error(err?.error?.message ?? `Abonelik kaydedilemedi (HTTP ${res.status})`)
  }
}

/** Aboneliği iptal eder (tarayıcı + sunucu). */
export async function unsubscribe(): Promise<void> {
  if (!pushSupported()) return
  const sub = await getExistingSubscription()
  if (!sub) return

  const endpoint = sub.endpoint
  await sub.unsubscribe()

  await fetch(`${apiBase()}${UNSUBSCRIBE_ENDPOINT}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint }),
  }).catch(() => {
    /* sunucu tarafı temizliği bir sonraki cron'da da yapılır */
  })
}
