/**
 * Push abonelikleri — KV üzerinde.
 *
 * Tasarım (kota bilinçli):
 *  - Tüm abonelikler TEK bir KV anahtarında JSON dizi olarak tutulur.
 *    Neden: ücretsiz plan günde 1.000 yazma ve AYNI anahtara saniyede 1 yazma.
 *    Abone başına ayrı anahtar kullanmak "listeleme"yi imkânsız kılar
 *    (KV'de prefix listesi var ama her abone = ayrı yazma).
 *  - Abone sayısı küçük olduğu için (kişisel proje) tek blob yeterli.
 *  - Bu yaklaşımın sınırı: eşzamanlı iki abonelikten biri kaybolabilir
 *    (read-modify-write). Kabul edildi; abone sayısı küçük ve bu bir
 *    bildirim kaybı değil, sadece o abonenin yeniden abone olması demek.
 *
 * Anahtar TTL'i YOK: abonelikler kalıcı olmalı.
 */

import type { PushSubscription } from './push'
import type { PushRule } from './watch-rules'

export type StoredSubscription = PushSubscription & {
  /** Kurallar istemciden gelir (kullanıcı arayüzünde tanımlanır). */
  rules: PushRule[]
  /** Bildirim dili. */
  lang: 'tr' | 'en'
  createdAt: number
}

const KEY = 'push:subs:v1'
/** Üst sınır: KV değer boyutu ve yazma maliyeti için. */
const MAX_SUBS = 200

export async function listSubscriptions(kv: KVNamespace): Promise<StoredSubscription[]> {
  try {
    const raw = await kv.get(KEY, 'json')
    if (!Array.isArray(raw)) return []
    return raw as StoredSubscription[]
  } catch {
    return []
  }
}

export async function saveSubscription(
  kv: KVNamespace,
  sub: StoredSubscription,
): Promise<{ count: number }> {
  const all = await listSubscriptions(kv)
  // Aynı endpoint varsa güncelle (kural/dil değişmiş olabilir).
  const idx = all.findIndex((s) => s.endpoint === sub.endpoint)
  if (idx >= 0) all[idx] = sub
  else all.push(sub)

  const trimmed = all.slice(-MAX_SUBS)
  await kv.put(KEY, JSON.stringify(trimmed))
  return { count: trimmed.length }
}

export async function removeSubscription(kv: KVNamespace, endpoint: string): Promise<{ count: number }> {
  const all = await listSubscriptions(kv)
  const next = all.filter((s) => s.endpoint !== endpoint)
  if (next.length !== all.length) {
    await kv.put(KEY, JSON.stringify(next))
  }
  return { count: next.length }
}

/** Ölü abonelikleri (404/410 dönen endpoint'ler) temizler. */
export async function pruneSubscriptions(
  kv: KVNamespace,
  deadEndpoints: string[],
): Promise<{ removed: number }> {
  if (deadEndpoints.length === 0) return { removed: 0 }
  const all = await listSubscriptions(kv)
  const dead = new Set(deadEndpoints)
  const next = all.filter((s) => !dead.has(s.endpoint))
  const removed = all.length - next.length
  if (removed > 0) await kv.put(KEY, JSON.stringify(next))
  return { removed }
}

/* ---------- Cron durumu ---------- */

const STATE_KEY = 'push:state:v1'

export type PushState = {
  /** Son kontrol edilen deprem zamanı (ms). Bir sonraki cron bunu kullanır. */
  lastCheckMs: number
  lastRunAt: string
  /** Son çalışmada gönderilen bildirim sayısı. */
  lastSent: number
}

export async function readState(kv: KVNamespace): Promise<PushState | null> {
  try {
    const raw = await kv.get(STATE_KEY, 'json')
    if (!raw || typeof raw !== 'object') return null
    return raw as PushState
  } catch {
    return null
  }
}

export async function writeState(kv: KVNamespace, state: PushState): Promise<void> {
  await kv.put(STATE_KEY, JSON.stringify(state))
}
