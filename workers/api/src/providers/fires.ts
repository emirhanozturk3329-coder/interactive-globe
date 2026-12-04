/**
 * Yangın sağlayıcısı — NASA EONET v3 (Earth Observatory Natural Event Tracker).
 *
 * Neden EONET: NASA FIRMS API anahtar istiyor; EONET anahtarsız çalışıyor ve
 * yangın olaylarını (başlık, koordinat, tarih, büyüklük) hazır veriyor.
 * Kapsam dünyadır, açık (closed) olmayan olaylar döner.
 */

import { fetchJson } from '../cache'

export type FireEvent = {
  id: string
  title: string
  /** Onaylı olay mı (prescribed/planlı yakma değil)? */
  isWildfire: boolean
  lon: number
  lat: number
  /** ISO tarih (son gözlem) */
  date: string
  /** Büyüklük (genelde dönüm/acre) */
  magnitude: number | null
  magnitudeUnit: string | null
  source: string
  sourceUrl: string
}

type EonetGeometry = {
  magnitudeValue?: number
  magnitudeUnit?: string
  date: string
  type: string
  coordinates: [number, number] | unknown
}

type EonetEvent = {
  id: string
  title: string
  closed: string | null
  categories: { id: string; title: string }[]
  sources: { id: string; url: string }[]
  geometry: EonetGeometry[]
}

type EonetResponse = { events: EonetEvent[] }

/**
 * @param days Geriye dönük gün sayısı (EONET `days` parametresi).
 * @param status 'open' → kapanmamış olaylar; 'all' → hepsi.
 */
export async function fetchFires(days = 30, status: 'open' | 'all' = 'open'): Promise<FireEvent[]> {
  const params = new URLSearchParams({
    category: 'wildfires',
    days: String(days),
    status,
  })

  const data = await fetchJson<EonetResponse>(
    `https://eonet.gsfc.nasa.gov/api/v3/events?${params.toString()}`,
  )

  const events = data.events ?? []
  const result: FireEvent[] = []

  for (const event of events) {
    // Son (en güncel) geometriyi al.
    const last = event.geometry?.[event.geometry.length - 1]
    if (!last || !Array.isArray(last.coordinates) || last.coordinates.length < 2) continue

    const [lon, lat] = last.coordinates as [number, number]
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue

    const source = event.sources?.[0]

    result.push({
      id: event.id,
      title: event.title,
      // "Prescribed Fire" = kontrollü yakma; görsel olarak ayrıştırmak için işaretle.
      isWildfire: !/prescribed|rx-/i.test(event.title),
      lon,
      lat,
      date: last.date,
      magnitude: typeof last.magnitudeValue === 'number' ? last.magnitudeValue : null,
      magnitudeUnit: last.magnitudeUnit ?? null,
      source: source?.id ?? 'EONET',
      sourceUrl: source?.url ?? `https://eonet.gsfc.nasa.gov/api/v3/events/${event.id}`,
    })
  }

  return result
}
