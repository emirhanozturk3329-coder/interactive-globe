/**
 * USGS Earthquake API sağlayıcısı.
 * Kaynak: https://earthquake.usgs.gov/fdsnws/event/1/
 * Anahtar gerektirmez, tarih aralığı ve minimum magnitüd destekler.
 */

import { fetchJson } from '../cache'

export type Earthquake = {
  id: string
  mag: number
  place: string
  time: number
  updated: number
  lon: number
  lat: number
  depth: number
  url: string
}

type UsgsFeature = {
  id: string
  properties: {
    mag: number | null
    place: string | null
    time: number
    updated: number
    url: string
  }
  geometry: { coordinates: [number, number, number] }
}

type UsgsResponse = { features: UsgsFeature[] }

export type UsgsQuery = {
  from: number
  to: number
  minmag: number
  limit: number
}

function toIso(ms: number): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Gecersiz tarih (invalid date): ${ms}`)
  }
  return date.toISOString().slice(0, 19) + 'Z'
}

/**
 * USGS aynı pencere için tek istek atılacak şekilde çağrılır.
 * `limit` büyük pencerelerde yanıt boyutunu sınırlar.
 */
export async function fetchEarthquakes(query: UsgsQuery): Promise<Earthquake[]> {
  const params = new URLSearchParams({
    format: 'geojson',
    starttime: toIso(query.from),
    endtime: toIso(query.to),
    minmagnitude: String(query.minmag),
    orderby: 'time',
    limit: String(query.limit),
  })

  const data = await fetchJson<UsgsResponse>(
    `https://earthquake.usgs.gov/fdsnws/event/1/query?${params.toString()}`,
  )

  return (data.features ?? [])
    .filter((f) => f.properties.mag != null)
    .map((f) => ({
      id: f.id,
      mag: f.properties.mag as number,
      place: f.properties.place ?? '—',
      time: f.properties.time,
      updated: f.properties.updated,
      lon: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
      depth: f.geometry.coordinates[2],
      url: f.properties.url,
    }))
}
