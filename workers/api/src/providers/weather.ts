/**
 * Hava durumu sağlayıcısı — Open-Meteo.
 *
 * Anahtarsız, ücretsiz, günlük 10.000 istek. Belirli noktalar için anlık hava
 * durumu döner. Haritada "hava katmanı" için birkaç büyük şehir noktası kullanılır.
 */

import { fetchJson } from '../cache'

export type WeatherPoint = {
  id: string
  name: string
  lon: number
  lat: number
  temperature: number | null
  windSpeed: number | null
  windDirection: number | null
  weatherCode: number | null
  isDay: boolean
}

type OpenMeteoResponse = {
  current?: {
    temperature_2m?: number
    wind_speed_10m?: number
    wind_direction_10m?: number
    weather_code?: number
    is_day?: number
  }
}

/** Haritada gösterilecek referans şehirler (sabit liste — API çağrısını sınırlı tutar). */
const CITIES: { id: string; name: string; lon: number; lat: number }[] = [
  { id: 'istanbul', name: 'İstanbul', lon: 28.98, lat: 41.01 },
  { id: 'ankara', name: 'Ankara', lon: 32.85, lat: 39.93 },
  { id: 'izmir', name: 'İzmir', lon: 27.14, lat: 38.42 },
  { id: 'london', name: 'Londra', lon: -0.13, lat: 51.51 },
  { id: 'paris', name: 'Paris', lon: 2.35, lat: 48.86 },
  { id: 'berlin', name: 'Berlin', lon: 13.4, lat: 52.52 },
  { id: 'moscow', name: 'Moskova', lon: 37.62, lat: 55.75 },
  { id: 'cairo', name: 'Kahire', lon: 31.24, lat: 30.04 },
  { id: 'dubai', name: 'Dubai', lon: 55.27, lat: 25.2 },
  { id: 'dehli', name: 'Delhi', lon: 77.21, lat: 28.61 },
  { id: 'tokyo', name: 'Tokyo', lon: 139.69, lat: 35.69 },
  { id: 'beijing', name: 'Pekin', lon: 116.41, lat: 39.9 },
  { id: 'seoul', name: 'Seul', lon: 126.98, lat: 37.57 },
  { id: 'singapore', name: 'Singapur', lon: 103.82, lat: 1.35 },
  { id: 'sydney', name: 'Sydney', lon: 151.21, lat: -33.87 },
  { id: 'newyork', name: 'New York', lon: -74.01, lat: 40.71 },
  { id: 'losangeles', name: 'Los Angeles', lon: -118.24, lat: 34.05 },
  { id: 'mexico', name: 'Meksiko', lon: -99.13, lat: 19.43 },
  { id: 'saopaulo', name: 'São Paulo', lon: -46.63, lat: -23.55 },
  { id: 'buenosaires', name: 'Buenos Aires', lon: -58.38, lat: -34.6 },
  { id: 'lagos', name: 'Lagos', lon: 3.38, lat: 6.52 },
  { id: 'johannesburg', name: 'Johannesburg', lon: 28.05, lat: -26.2 },
]

async function fetchOne(city: (typeof CITIES)[number]): Promise<WeatherPoint | null> {
  try {
    const params = new URLSearchParams({
      latitude: String(city.lat),
      longitude: String(city.lon),
      current: 'temperature_2m,wind_speed_10m,wind_direction_10m,weather_code,is_day',
    })

    const data = await fetchJson<OpenMeteoResponse>(
      `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
    )

    const c = data.current
    if (!c) return null

    return {
      id: city.id,
      name: city.name,
      lon: city.lon,
      lat: city.lat,
      temperature: typeof c.temperature_2m === 'number' ? c.temperature_2m : null,
      windSpeed: typeof c.wind_speed_10m === 'number' ? c.wind_speed_10m : null,
      windDirection: typeof c.wind_direction_10m === 'number' ? c.wind_direction_10m : null,
      weatherCode: typeof c.weather_code === 'number' ? c.weather_code : null,
      isDay: c.is_day === 1,
    }
  } catch {
    return null
  }
}

export async function fetchWeather(): Promise<WeatherPoint[]> {
  // Sıralı değil, paralel ama sınırlı: 22 şehir tek seferde Open-Meteo'ya nazik.
  const results = await Promise.all(CITIES.map((c) => fetchOne(c)))
  return results.filter((p): p is WeatherPoint => p !== null)
}
