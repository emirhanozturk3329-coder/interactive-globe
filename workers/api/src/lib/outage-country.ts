/**
 * Radar olayından haritada gösterilecek ülke kodlarını çıkarır — saf fonksiyon.
 *
 * Radar iki ayrı kırılımda olay veriyor:
 *  - ÜLKE düzeyi  → `locations: ["PF"]` dolu
 *  - ASN düzeyi   → `locations` BOŞ, ülke `asnsDetails[].location.code` içinde
 *    (ör. Movistar Kolombiya AS3816)
 *
 * Bu yedek olmadan olayların yaklaşık yarısı haritada görünmüyordu.
 */

export type OutageCountriesInput = {
  locations?: (string | null | undefined)[]
  asnsDetails?: {
    asn?: string
    name?: string
    location?: { code?: string; name?: string } | null
  }[]
}

const isAlpha2 = (c: unknown): c is string => typeof c === 'string' && /^[A-Za-z]{2}$/.test(c)

export function outageCountryCodes(a: OutageCountriesInput): string[] {
  const direct = (a.locations ?? []).filter(isAlpha2)
  if (direct.length > 0) return [...new Set(direct.map((c) => c.toUpperCase()))]

  const viaAsn = (a.asnsDetails ?? [])
    .map((d) => d.location?.code)
    .filter(isAlpha2)
  return [...new Set(viaAsn.map((c) => c.toUpperCase()))]
}
