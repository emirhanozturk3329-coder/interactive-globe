/**
 * Deprem cache penceresi hesabı — saf fonksiyon (yan etkisiz).
 *
 * Neden ayrı modül: bu mantık KV yazma sayısını doğrudan belirliyor.
 * Ücretsiz plan günde 1.000 yazma veriyor; anahtar ham milisaniye olduğunda
 * zaman çubuğundaki her hareket yeni anahtar üretiyordu (~20.400 olası anahtar).
 *
 * Kural: cache anahtarı, veriyi TAM belirleyen en kaba pencereye yuvarlanır;
 * büyük pencere bir kez indirilip istenen aralığa süzülür.
 */

/** Bu eşiğin altında aylık pencere USGS limitini aşabilir → hassas mod. */
export const MIN_PRECISE_MAG = 2.5

const LIVE_WINDOW_MS = 10 * 60 * 1000
const ARCHIVE_AFTER_MS = 7 * 24 * 60 * 60 * 1000
const LIVE_BUCKET_MS = 5 * 60 * 1000
/** Aylık M2.5+ hacmi ölçüldü: ~4.300 olay (USGS limiti 20.000). */
const ARCHIVE_LIMIT = 20000

export type CacheWindowInput = {
  from: number
  to: number
  minmag: number
  limit: number
  /** "Şimdi" (test edilebilirlik için dışarıdan verilir). */
  now: number
}

export type CacheWindow = {
  /** KV anahtarının pencere kısmı. */
  cacheFrom: number
  cacheTo: number
  cacheLimit: number
  /** true → indirilen geniş pencere istenen aralığa süzülmeli. */
  needsFilter: boolean
  ttlSeconds: number
  isLive: boolean
  archive: boolean
}

/** Verilen ayın ilk milisaniyesi (UTC). */
function monthStart(ms: number): number {
  const d = new Date(ms)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)
}

/** Verilen ayın son milisaniyesi (UTC). */
function monthEnd(ms: number): number {
  const d = new Date(ms)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - 1
}

export function earthquakeCacheWindow(input: CacheWindowInput): CacheWindow {
  const { from, to, minmag, limit, now } = input

  const isLive = now - to < LIVE_WINDOW_MS
  const archive = now - to > ARCHIVE_AFTER_MS
  const ttlSeconds = isLive ? 300 : archive ? 7 * 24 * 60 * 60 : 3600

  // Canlı: 5 dakikalık kova — tüm kullanıcılar aynı kaydı paylaşır.
  if (isLive) {
    const cacheFrom = Math.floor(from / LIVE_BUCKET_MS) * LIVE_BUCKET_MS
    const cacheTo = Math.ceil(to / LIVE_BUCKET_MS) * LIVE_BUCKET_MS
    return {
      cacheFrom,
      cacheTo,
      cacheLimit: limit,
      needsFilter: cacheFrom !== from || cacheTo !== to,
      ttlSeconds,
      isLive,
      archive,
    }
  }

  // Arşiv: veri değişmez → aya yuvarla, aylık veriyi tek kez indir.
  // Doğruluk: aylık pencere istenen aralığın üst kümesidir, sonra süzülür.
  if (archive && minmag >= MIN_PRECISE_MAG) {
    return {
      cacheFrom: monthStart(from),
      cacheTo: monthEnd(to),
      cacheLimit: ARCHIVE_LIMIT,
      needsFilter: true,
      ttlSeconds,
      isLive,
      archive,
    }
  }

  // Kalan durum: son 7 günün geçmişi ya da düşük magnitüd arşivi.
  // Hassas davran: pencereyi değiştirme (düşük minmag'da aylık pencere
  // USGS'in 20.000 sınırını aşabilir ve veri sessizce kesilirdi).
  return {
    cacheFrom: from,
    cacheTo: to,
    cacheLimit: limit,
    needsFilter: false,
    ttlSeconds,
    isLive,
    archive,
  }
}
