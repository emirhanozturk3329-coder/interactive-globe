/**
 * Uçuş sağlayıcısı — adsb.fi (OpenData ADS-B), anahtarsız.
 *
 * Neden adsb.fi: OpenSky, Cloudflare Worker'lardan erişilemiyor (HTTP 522).
 * adsb.fi anahtarsız çalışıyor ve aynı veriyi (konum, irtifa, hız, yön) veriyor.
 *
 * API: /api/v2/lat/{lat}/lon/{lon}/dist/{dist_nm}
 *   - Dönen alanlar: hex, flight (çağrı adı), alt_baro (feet), gs (knots),
 *     track (derece), lat, lon, t (uçak tipi), desc
 */

import { fetchJson } from '../cache'

export type Flight = {
  icao24: string
  callsign: string | null
  /** Uçak tipi (ör. A320, B738) */
  aircraftType: string | null
  /** metre (deniz seviyesinden) */
  altitude: number | null
  /** m/s */
  velocity: number | null
  /** derece, 0 = kuzey */
  heading: number | null
  lon: number
  lat: number
  onGround: boolean
}

type AdsbFiAircraft = {
  hex: string
  flight?: string
  t?: string
  desc?: string
  alt_baro?: number | 'ground'
  gs?: number
  track?: number
  lat?: number
  lon?: number
}

type AdsbFiResponse = {
  now?: number
  aircraft?: AdsbFiAircraft[]
}

export type BoundingBox = {
  lamin: number
  lomin: number
  lamax: number
  lomax: number
}

/** Dünya geneli için kaba kutu (adsb.fi tek nokta + yarıçap ister). */
export const WORLD_BBOX: BoundingBox = { lamin: -60, lomin: -180, lamax: 75, lomax: 180 }

const FEET_TO_M = 0.3048
const KNOTS_TO_MS = 0.514444

/** bbox merkezini ve yarıçapını (deniz mili) hesaplar. */
function bboxToCenterRadius(bbox: BoundingBox): { lat: number; lon: number; radiusNm: number } {
  const lat = (bbox.lamin + bbox.lamax) / 2
  let lon = (bbox.lomin + bbox.lomax) / 2

  // Tarih çizgisini geçen kutular için basit normalizasyon.
  if (lon > 180) lon -= 360
  if (lon < -180) lon += 360

  const dLatNm = ((bbox.lamax - bbox.lamin) / 2) * 60 // 1 derece ≈ 60 deniz mili
  const dLonNm = ((bbox.lomax - bbox.lomin) / 2) * 60 * Math.cos((lat * Math.PI) / 180)
  const radiusNm = Math.sqrt(dLatNm * dLatNm + dLonNm * dLonNm)

  return { lat, lon, radiusNm }
}

/**
 * Verilen bölgedeki uçuşlar.
 * @param bbox Coğrafi kutu.
 * @param limit Döndürülecek en fazla uçuş (harita performansı için).
 */
export async function fetchFlights(bbox: BoundingBox, limit = 400): Promise<Flight[]> {
  const { lat, lon, radiusNm } = bboxToCenterRadius(bbox)
  // adsb.fi yarıçapı 250 nm ile sınırlı.
  const dist = Math.max(5, Math.min(250, Math.round(radiusNm)))

  const data = await fetchJson<AdsbFiResponse>(
    `https://opendata.adsb.fi/api/v2/lat/${lat.toFixed(3)}/lon/${lon.toFixed(3)}/dist/${dist}`,
  )

  const aircraft = data.aircraft ?? []
  const flights: Flight[] = []

  for (const a of aircraft) {
    if (typeof a.lat !== 'number' || typeof a.lon !== 'number') continue

    const onGround = a.alt_baro === 'ground'
    const altFeet = typeof a.alt_baro === 'number' ? a.alt_baro : null

    flights.push({
      icao24: a.hex,
      callsign: typeof a.flight === 'string' ? a.flight.trim() || null : null,
      aircraftType: a.t ?? a.desc ?? null,
      altitude: altFeet != null ? Math.round(altFeet * FEET_TO_M) : null,
      velocity: typeof a.gs === 'number' ? Math.round(a.gs * KNOTS_TO_MS) : null,
      heading: typeof a.track === 'number' ? a.track : null,
      lon: a.lon,
      lat: a.lat,
      onGround,
    })

    if (flights.length >= limit) break
  }

  return flights
}
