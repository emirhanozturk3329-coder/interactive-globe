/**
 * Arka plan bildirim kontrolü (Cloudflare Cron Trigger).
 *
 * Akış:
 *  1. Son kontrolden bu yana geçen süredeki depremleri USGS'ten al.
 *  2. Kayıtlı push aboneliklerinin kurallarını değerlendir.
 *  3. Eşleşme varsa her aboneye şifreli Web Push gönder.
 *  4. Ölü endpoint'leri temizle, son kontrol zamanını yaz.
 *
 * KV YAZMA BÜTÇESİ (ücretsiz plan: 1.000/gün):
 *  - Cron her 10 dk → 144 çalışma/gün
 *  - Her çalışma: 1 durum yazması (+ yalnızca ölü abone varsa 1 ek yazma)
 *  - Bildirim göndermek KV'ye YAZMAZ (push servisine HTTP gider)
 *  → ~144 yazma/gün = kotanın %14'ü. Güvenli.
 */

import { sendPush, type PushSubscription } from './push.ts'
import { listSubscriptions, pruneSubscriptions, readState, writeState } from './push-store.ts'
import { buildPushMessage, findNewMatches, type QuakeLike } from './watch-rules.ts'

/** Örtüşme payı: cron gecikirse deprem kaçmasın. */
const OVERLAP_MS = 5 * 60 * 1000
/** İlk çalışmada (durum yokken) geriye bakılacak süre. */
const FIRST_RUN_LOOKBACK_MS = 60 * 60 * 1000
/** USGS'ten çekilecek en düşük magnitüd — push için 2.5 yeterli. */
const MIN_MAG = 2.5

/**
 * Deprem çekme işlevi — DIŞARIDAN verilir.
 *
 * Neden: bu modülü Node testlerinde çalıştırabilmek için hiçbir provider'a
 * (ve dolayısıyla zincirleme importlara) bağlı olmaması gerekir. Üretimde
 * index.ts gerçek `fetchEarthquakes`'i geçer, testte sahte fonksiyon geçilir.
 */
export type QuakeFetcher = (query: {
  from: number
  to: number
  minmag: number
  limit: number
}) => Promise<QuakeLike[]>

export type CronResult = {
  ok: boolean
  checked: number
  matchedSubs: number
  sent: number
  failed: number
  pruned: number
  windowMs: number
  error?: string
}

export async function runOutagePushCheck(
  env: {
    CACHE?: KVNamespace
    VAPID_PUBLIC_KEY?: string
    VAPID_PRIVATE_KEY?: string
    VAPID_SUBJECT?: string
  },
  fetchQuakes: QuakeFetcher,
  now = Date.now(),
): Promise<CronResult> {
  const kv = env.CACHE
  const result: CronResult = {
    ok: false,
    checked: 0,
    matchedSubs: 0,
    sent: 0,
    failed: 0,
    pruned: 0,
    windowMs: 0,
  }

  if (!kv) {
    result.error = 'CACHE (KV) binding yok'
    return result
  }

  const state = await readState(kv)
  const since = state ? state.lastCheckMs - OVERLAP_MS : now - FIRST_RUN_LOOKBACK_MS
  result.windowMs = now - since

  // 1) Abone yoksa USGS'i yormadan çık (ama durumu ilerlet).
  const subs = await listSubscriptions(kv)
  if (subs.length === 0) {
    await writeState(kv, { lastCheckMs: now, lastRunAt: new Date(now).toISOString(), lastSent: 0 })
    result.ok = true
    return result
  }

  // 2) Depremleri al.
  let quakes: QuakeLike[]
  try {
    quakes = await fetchQuakes({ from: since, to: now, minmag: MIN_MAG, limit: 2000 })
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error)
    // Durumu İLERLETME: bir sonraki cron aynı pencereyi tekrar dener.
    return result
  }
  result.checked = quakes.length

  // 3) VAPID yoksa gönderemeyiz.
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    result.error = 'VAPID anahtarları tanımlı değil'
    return result
  }
  const vapid = {
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
    subject: env.VAPID_SUBJECT ?? 'mailto:noreply@example.com',
  }

  // 4) Her aboneyi kendi kurallarına göre değerlendir.
  const dead: string[] = []

  for (const sub of subs) {
    if (!sub.rules || sub.rules.length === 0) continue

    const matches = findNewMatches(quakes, sub.rules, since)
    if (matches.length === 0) continue

    result.matchedSubs++

    // Aynı deprem birden çok kurala takılabilir; tek bildirimde birleştir.
    const allQuakes = matches.flatMap((m) => m.quakes)
    const unique = [...new Map(allQuakes.map((q) => [q.id, q])).values()]
    const primary = matches.reduce((a, b) => (b.quakes[0].mag > a.quakes[0].mag ? b : a))

    try {
      const message = buildPushMessage(primary.rule, unique, sub.lang ?? 'tr')
      const res = await sendPush(sub as PushSubscription, message, vapid)

      if (res.ok) {
        result.sent++
      } else if (res.status === 404 || res.status === 410) {
        // Abonelik artık geçersiz (tarayıcı izni kaldırmış).
        dead.push(sub.endpoint)
      } else {
        result.failed++
      }
    } catch {
      result.failed++
    }
  }

  // 5) Ölü abonelikleri temizle.
  if (dead.length > 0) {
    result.pruned = (await pruneSubscriptions(kv, dead)).removed
  }

  // 6) Durumu yaz (tek yazma).
  await writeState(kv, {
    lastCheckMs: now,
    lastRunAt: new Date(now).toISOString(),
    lastSent: result.sent,
  })

  result.ok = true
  return result
}
