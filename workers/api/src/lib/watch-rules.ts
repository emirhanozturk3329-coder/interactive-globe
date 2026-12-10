/**
 * İzleme kuralı değerlendirme — Worker tarafı (arka plan push için).
 *
 * Bu modül web tarafındaki `apps/web/src/lib/watchlist.ts` ile AYNI kural
 * semantiğini kullanır. Kopyalanmasının nedeni: iki ayrı paket (apps/web ve
 * workers/api) ayrı ayrı derleniyor; ortak bir paket kurmak bu proje için
 * gereğinden fazla altyapı olurdu. Bölge kutuları ve eşleşme kuralı burada
 * tek doğruluk kaynağı olarak tutulur ve test edilir.
 *
 * ÖNEMLİ: iki dosyadaki REGIONS aynı olmalı. Değiştirirsen ikisini de değiştir
 * (tests/watch-regions.test.mjs bunu kontrol eder).
 */

export type RegionId =
  | 'world'
  | 'turkey'
  | 'europe'
  | 'middleEast'
  | 'americas'
  | 'asiaPacific'

export type BBox = {
  minLat: number
  minLon: number
  maxLat: number
  maxLon: number
}

/** apps/web/src/lib/watchlist.ts ile BİREBİR aynı olmalı. */
export const REGIONS: Record<RegionId, BBox> = {
  world: { minLat: -90, minLon: -180, maxLat: 90, maxLon: 180 },
  turkey: { minLat: 35.5, minLon: 25.5, maxLat: 42.5, maxLon: 45.0 },
  europe: { minLat: 34, minLon: -25, maxLat: 72, maxLon: 45 },
  middleEast: { minLat: 12, minLon: 25, maxLat: 42, maxLon: 63 },
  americas: { minLat: -56, minLon: -170, maxLat: 72, maxLon: -30 },
  asiaPacific: { minLat: -50, minLon: 45, maxLat: 60, maxLon: 180 },
}

export type PushRule = {
  region: RegionId
  minMag: number
}

export type QuakeLike = {
  id: string
  mag: number
  lat: number
  lon: number
  place: string
  time: number
}

export function inRegion(lat: number, lon: number, region: RegionId): boolean {
  const b = REGIONS[region] ?? REGIONS.world
  return lat >= b.minLat && lat <= b.maxLat && lon >= b.minLon && lon <= b.maxLon
}

export function matchesRule(quake: QuakeLike, rule: PushRule): boolean {
  if (!Number.isFinite(quake.mag) || quake.mag < rule.minMag) return false
  return inRegion(quake.lat, quake.lon, rule.region)
}

/**
 * Deprem listesini kurallara göre değerlendirir; her kural için YENİ eşleşmeleri
 * döndürür.
 *
 * @param sinceMs Yalnızca bu andan sonraki depremler "yeni" sayılır.
 *                (Cron çalışması arasındaki pencere.)
 */
export function findNewMatches(
  quakes: QuakeLike[],
  rules: PushRule[],
  sinceMs: number,
): { rule: PushRule; quakes: QuakeLike[] }[] {
  const recent = quakes.filter((q) => q.time > sinceMs)
  if (recent.length === 0) return []

  const out: { rule: PushRule; quakes: QuakeLike[] }[] = []
  for (const rule of rules) {
    const matched = recent.filter((q) => matchesRule(q, rule))
    if (matched.length > 0) out.push({ rule, quakes: matched })
  }
  return out
}

/** Push bildirimi gövdesi (düz metin; service worker gösterir). */
export function buildPushMessage(
  rule: PushRule,
  quakes: QuakeLike[],
  lang: 'tr' | 'en',
): { title: string; body: string; tag: string; url: string } {
  const strongest = quakes.reduce((a, b) => (b.mag > a.mag ? b : a))
  const region = regionLabel(rule.region, lang)

  const title =
    quakes.length === 1
      ? lang === 'tr'
        ? `${region} · M${strongest.mag.toFixed(1)} deprem`
        : `${region} · M${strongest.mag.toFixed(1)} earthquake`
      : lang === 'tr'
        ? `${region} · ${quakes.length} yeni deprem (en büyük M${strongest.mag.toFixed(1)})`
        : `${region} · ${quakes.length} new earthquakes (largest M${strongest.mag.toFixed(1)})`

  return {
    title,
    body: strongest.place,
    // Aynı kural için ardışık bildirimler üst üste yığılmasın.
    tag: `globe-watch-${rule.region}-${rule.minMag}`,
    // Bildirime tıklanınca açılacak adres.
    url: './',
  }
}

const LABELS: Record<RegionId, { tr: string; en: string }> = {
  world: { tr: 'Dünya', en: 'World' },
  turkey: { tr: 'Türkiye', en: 'Türkiye' },
  europe: { tr: 'Avrupa', en: 'Europe' },
  middleEast: { tr: 'Orta Doğu', en: 'Middle East' },
  americas: { tr: 'Amerika', en: 'Americas' },
  asiaPacific: { tr: 'Asya-Pasifik', en: 'Asia-Pacific' },
}

export function regionLabel(region: RegionId, lang: 'tr' | 'en'): string {
  return (LABELS[region] ?? LABELS.world)[lang]
}
