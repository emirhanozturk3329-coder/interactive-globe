/**
 * İnternet kesintisi sağlayıcısı — Cloudflare Radar Outage Center (CROC).
 *
 * Neden Radar: kesintiyi (ülke, neden, kapsam, başlangıç/bitiş) hazır veriyor.
 * IODA gibi alternatiflere göre alan adları sabit ve dokümante edilmiş.
 *
 * ÖNEMLİ — koordinat sorunu:
 *   `annotations/outages` yanıtı KOORDİNAT İÇERMEZ, yalnızca ülke kodu döner
 *   (`locations: ["UA"]`). Konum için `entities/locations/{code}` ayrıca
 *   çağrılır ve sonucu çağıran taraf (route) KV'de uzun süre cache'ler.
 *   Bu yüzden işaretçiler ÜLKE MERKEZİNE düşer, olayın tam yerine değil.
 *
 * Token: `CLOUDFLARE_RADAR_TOKEN` (wrangler secret). Koda asla yazılmaz.
 */

import { fetchJson } from '../cache'

const RADAR_API = 'https://api.cloudflare.com/client/v4/radar'

export type OutageEvent = {
  id: string
  /** Ülke alpha-2 kodu (ör. "UA"). */
  locationCode: string
  locationName: string
  /** Ülke merkezi — olayın tam konumu değil (bkz. dosya başı notu). */
  lon: number
  lat: number
  /** Kesinti nedeni: POWER_OUTAGE, CABLE_CUT, GOVERNMENT_DIRECTED, ... */
  cause: string
  /** Kapsam: NATIONWIDE, REGIONAL, NETWORK, PLATFORM. */
  type: string
  /** Alt-ulusal kapsam açıklaması (ör. "Multiple cities in Florida"). */
  scope: string | null
  description: string | null
  startDate: string
  endDate: string | null
  /** endDate yoksa kesinti hâlâ sürüyor. */
  active: boolean
  linkedUrl: string | null
}

export type OutageLocation = {
  lon: number
  lat: number
  name: string
}

type RadarEnvelope<T> = {
  success: boolean
  errors?: { code: number; message: string }[]
  result: T
}

type AnnotationOutage = {
  id?: string
  description: string | null
  scope: string | null
  startDate: string
  endDate: string | null
  locations?: string[]
  locationsDetails?: { code: string; name: string }[]
  asnsDetails?: { asn: string; name: string; location?: { code: string; name: string } }[]
  eventType: string
  linkedUrl: string | null
  outage?: { outageCause?: string; outageType?: string }
}

type OutagesResponse = { annotations: AnnotationOutage[] }

type LocationResponse = {
  location: {
    alpha2: string
    name: string
    latitude: string
    longitude: string
  }
}

/** Radar hata zarfını tek biçimli hataya çevirir (fetchJson 200 olsa da success=false olabilir). */
function assertSuccess<T>(body: RadarEnvelope<T>, what: string): T {
  if (!body.success) {
    const detail = body.errors?.map((e) => `${e.code} ${e.message}`).join('; ') ?? 'bilinmeyen'
    throw new Error(`Upstream Radar ${what} basarisiz: ${detail}`)
  }
  return body.result
}

/**
 * Ülke/bölge merkezini Radar'dan alır. Sık değişmez; route 7 gün cache'ler.
 * @param code ISO alpha-2 (ör. "TR")
 */
export async function fetchOutageLocation(
  code: string,
  token: string,
): Promise<OutageLocation | null> {
  const body = await fetchJson<RadarEnvelope<LocationResponse>>(
    `${RADAR_API}/entities/locations/${encodeURIComponent(code)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )

  // Bilinmeyen kod: 200 + success=false dönebilir; tek olay eksik kalsın, tüm katman düşmesin.
  if (!body.success) return null

  const loc = body.result?.location
  if (!loc) return null

  const lat = Number(loc.latitude)
  const lon = Number(loc.longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null

  return { lat, lon, name: loc.name || loc.alpha2 || code }
}

/**
 * Bir olayın haritadaki ülke kodlarını bulur.
 *
 * Radar iki ayrı kırılımda olay veriyor:
 *  - ÜLKE düzeyi  → `locations: ["PF"]` dolu
 *  - ASN düzeyi   → `locations` BOŞ, ülke `asnsDetails[].location.code` içinde
 * Örneğin Movistar Kolombiya (AS3816) kesintisi yalnızca ASN alanında ülke taşır.
 * Bu yedek olmadan olayların ~%45'i haritada görünmüyordu.
 */
function outageCountryCodes(a: AnnotationOutage): string[] {
  const isAlpha2 = (c: unknown): c is string => typeof c === 'string' && /^[A-Za-z]{2}$/.test(c)

  const direct = (a.locations ?? []).filter(isAlpha2)
  if (direct.length > 0) return [...new Set(direct.map((c) => c.toUpperCase()))]

  const viaAsn = (a.asnsDetails ?? [])
    .map((d) => d.location?.code)
    .filter(isAlpha2)
  return [...new Set(viaAsn.map((c) => c.toUpperCase()))]
}

/**
 * Son `dateRange` içindeki kesintiler.
 *
 * @param resolve Ülke kodunu koordinata çeviren fonksiyon (route cache'li sürümü geçer).
 * @param dateRange Radar biçimi: "7d", "30d" ... (en fazla 52w)
 */
export async function fetchOutages(
  token: string,
  resolve: (code: string) => Promise<OutageLocation | null>,
  dateRange = '30d',
  limit = 100,
): Promise<OutageEvent[]> {
  const params = new URLSearchParams({
    dateRange,
    limit: String(limit),
    format: 'json',
  })

  const body = await fetchJson<RadarEnvelope<OutagesResponse>>(
    `${RADAR_API}/annotations/outages?${params.toString()}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  const annotations = assertSuccess(body, 'annotations/outages').annotations ?? []

  // Aynı ülke birden çok olayda geçebilir: her kodu bir kez çöz.
  const codes = [...new Set(annotations.flatMap(outageCountryCodes))]

  const resolved = new Map<string, OutageLocation>()
  // Paralel çöz: ilk istekte en fazla ~30 ülke olur, sonrakiler cache'ten gelir.
  const pairs = await Promise.all(
    codes.map(async (code) => [code, await resolve(code)] as const),
  )
  for (const [code, loc] of pairs) {
    if (loc) resolved.set(code, loc)
  }

  const nameByCode = new Map<string, string>()
  for (const a of annotations) {
    for (const d of a.locationsDetails ?? []) nameByCode.set(d.code.toUpperCase(), d.name)
    for (const d of a.asnsDetails ?? []) {
      if (d.location?.code) nameByCode.set(d.location.code.toUpperCase(), d.location.name)
    }
  }

  const result: OutageEvent[] = []

  for (const a of annotations) {
    for (const code of outageCountryCodes(a)) {
      const loc = resolved.get(code)
      // Konumu çözülemeyen olay haritada gösterilemez; sessizce atla.
      if (!loc) continue

      result.push({
        // Radar bazen id vermiyor: ülke + başlangıçtan deterministik bir kimlik üret.
        id: `${a.id ?? `${code}-${a.startDate}`}:${code}`,
        locationCode: code,
        locationName: nameByCode.get(code) ?? loc.name,
        lon: loc.lon,
        lat: loc.lat,
        cause: a.outage?.outageCause ?? 'UNKNOWN',
        type: a.outage?.outageType ?? 'NATIONWIDE',
        scope: a.scope ?? null,
        description: a.description ?? null,
        startDate: a.startDate,
        endDate: a.endDate ?? null,
        active: !a.endDate,
        linkedUrl: a.linkedUrl ?? null,
      })
    }
  }

  // Devam edenler önce, sonra en yeni başlayan.
  result.sort((x, y) => {
    if (x.active !== y.active) return x.active ? -1 : 1
    return Date.parse(y.startDate) - Date.parse(x.startDate)
  })

  return result
}
