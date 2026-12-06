/**
 * İzleme listesi (watchlist) — saf mantık.
 *
 * Bu dosya BİLİNÇLİ olarak yan etkisizdir ve hiçbir uygulama modülüne bağımlı
 * değildir; böylece Node ile birim testi yapılabilir (bkz. tests/watchlist.test.mjs).
 *
 * Kural modeli: bölge (bbox) + minimum magnitüd. Kullanıcı "Türkiye'de M4+ olursa
 * haber ver" gibi bir kural tanımlar.
 */

/** Deprem verisinden ihtiyaç duyduğumuz alanlar (Earthquake bunu yapısal olarak sağlar). */
export type QuakeLike = {
  id: string
  mag: number
  lat: number
  lon: number
  place: string
  time: number
}

export type RegionId =
  | 'world'
  | 'turkey'
  | 'europe'
  | 'middleEast'
  | 'americas'
  | 'asiaPacific'

export type BBox = {
  /** Güney */
  minLat: number
  /** Batı */
  minLon: number
  /** Kuzey */
  maxLat: number
  /** Doğu */
  maxLon: number
}

/**
 * Bölge sınırları kaba dikdörtgenlerdir (tam sınır çizimi değil).
 * Amaç: kullanıcının ilgi alanını yaklaşık olarak süzmek. Bu yüzden kenar
 * durumlarda komşu ülkelerin depremleri de kurala takılabilir.
 */
export const REGIONS: Record<RegionId, BBox> = {
  world: { minLat: -90, minLon: -180, maxLat: 90, maxLon: 180 },
  // Türkiye ve yakın çevresi
  turkey: { minLat: 35.5, minLon: 25.5, maxLat: 42.5, maxLon: 45.0 },
  // Avrupa (İzlanda'dan Kafkasya'ya kadar kaba kutu)
  europe: { minLat: 34, minLon: -25, maxLat: 72, maxLon: 45 },
  // Orta Doğu
  middleEast: { minLat: 12, minLon: 25, maxLat: 42, maxLon: 63 },
  // Amerika kıtaları
  americas: { minLat: -56, minLon: -170, maxLat: 72, maxLon: -30 },
  // Asya-Pasifik
  asiaPacific: { minLat: -50, minLon: 45, maxLat: 60, maxLon: 180 },
}

export type WatchRule = {
  id: string
  region: RegionId
  /** Bu magnitüd ve üzeri eşleşir. */
  minMag: number
  enabled: boolean
  createdAt: number
}

/** Kural başına saklanan "görüldü" kimlik üst sınırı (localStorage şişmesin). */
export const MAX_SEEN_PER_RULE = 300

export type SeenMap = Record<string, string[]>

export type QuakeAlert = {
  ruleId: string
  region: RegionId
  minMag: number
  /** Bu kontrolde yeni eşleşen olaylar. */
  fresh: QuakeLike[]
  count: number
  /** Yeni olayların en büyüğü (mesaj için). */
  strongest: QuakeLike
}

export function inRegion(lat: number, lon: number, region: RegionId): boolean {
  const b = REGIONS[region] ?? REGIONS.world
  return lat >= b.minLat && lat <= b.maxLat && lon >= b.minLon && lon <= b.maxLon
}

/** Bir deprem kurala uyuyor mu? */
export function matchesRule(quake: QuakeLike, rule: WatchRule): boolean {
  if (!Number.isFinite(quake.mag) || quake.mag < rule.minMag) return false
  return inRegion(quake.lat, quake.lon, rule.region)
}

/**
 * Tüm kuralları değerlendirir.
 *
 * İlk değerlendirmede (kural için hiç `seen` kaydı yoksa) **uyarı üretilmez**;
 * yalnızca mevcut eşleşmeler "görüldü" olarak işaretlenir. Aksi halde kullanıcı
 * sayfayı ilk açtığında geçmişteki tüm olaylar için bildirim yağardı.
 */
export function evaluateRules(
  rules: WatchRule[],
  quakes: QuakeLike[],
  seen: SeenMap,
): { alerts: QuakeAlert[]; seen: SeenMap } {
  const nextSeen: SeenMap = { ...seen }
  const alerts: QuakeAlert[] = []

  for (const rule of rules) {
    if (!rule.enabled) continue

    const matched = quakes.filter((q) => matchesRule(q, rule))
    const previous = seen[rule.id]

    // İlk gözlem: taban çizgisi kur, uyarı verme.
    if (previous === undefined) {
      nextSeen[rule.id] = matched.slice(0, MAX_SEEN_PER_RULE).map((q) => q.id)
      continue
    }

    const known = new Set(previous)
    const fresh = matched.filter((q) => !known.has(q.id))

    // Yeni kimlikleri başa ekle, eskileri sınırda tut.
    if (fresh.length > 0) {
      nextSeen[rule.id] = [
        ...fresh.map((q) => q.id),
        ...previous.filter((id) => !fresh.some((q) => q.id === id)),
      ].slice(0, MAX_SEEN_PER_RULE)

      const strongest = fresh.reduce((a, b) => (b.mag > a.mag ? b : a))
      alerts.push({
        ruleId: rule.id,
        region: rule.region,
        minMag: rule.minMag,
        fresh,
        count: fresh.length,
        strongest,
      })
    }
  }

  // En güçlü uyarı başta.
  alerts.sort((a, b) => b.strongest.mag - a.strongest.mag)
  return { alerts, seen: nextSeen }
}

/** Yeni kural kimliği. */
export function newRuleId(): string {
  const rand = globalThis.crypto?.randomUUID?.()
  return rand ?? `rule-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}
