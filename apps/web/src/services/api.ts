/**
 * API istemcisi (client). Tüm çağrılar kendi Worker'ımıza gider.
 * Geliştirmede Vite proxy'si (/api → localhost:8787) devreye girer.
 */

const BASE = import.meta.env.VITE_API_BASE ?? ''

export type ApiMeta = {
  servedAt: string
  cached?: boolean
  cachedAt?: string
  source?: string
  [key: string]: unknown
}

export type ApiEnvelope<T> = {
  data: T
  meta: ApiMeta
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<ApiEnvelope<T>> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })

  const body = await res.json().catch(() => null)

  if (!res.ok) {
    const message = body?.error?.message ?? `HTTP ${res.status}`
    throw new ApiError(message, res.status)
  }

  return body as ApiEnvelope<T>
}

/* ---------- Sağlık (health) ---------- */

export type Health = {
  status: string
  version: string
  environment: string
  cache: string
}

export function getHealth() {
  return request<Health>('/api/health')
}

/* ---------- Depremler (earthquakes) ---------- */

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

export function getEarthquakes(params: { from: number; to: number; minmag?: number; limit?: number }) {
  const query = new URLSearchParams({
    from: String(Math.round(params.from)),
    to: String(Math.round(params.to)),
    minmag: String(params.minmag ?? 2.5),
    limit: String(params.limit ?? 800),
  })
  return request<Earthquake[]>(`/api/earthquakes?${query.toString()}`)
}

/* ---------- Uydular (satellites) ---------- */

export type TleBlock = { name: string; line1: string; line2: string }
export type TleResponse = { iss: TleBlock | null; tiangong: TleBlock | null }

export function getTle() {
  return request<TleResponse>('/api/orbit/tle')
}

/* ---------- Finans (finance) ---------- */

export type Quote = {
  symbol: string
  label: string
  value: number
  changePct?: number
}

export type FinanceResponse = {
  currencies: Quote[]
  crypto: Quote[]
  base: string
  updatedAt: string
}

export function getFinance() {
  return request<FinanceResponse>('/api/finance')
}

/* ---------- Haberler (news) ---------- */

export type NewsItem = {
  title: string
  link: string
  source: string
  publishedAt: string | null
}

export type NewsTopic = 'world' | 'technology' | 'science'

export function getNews(topic: NewsTopic) {
  return request<NewsItem[]>(`/api/news?topic=${topic}`)
}

/* ---------- Yangınlar (fires) ---------- */

export type FireEvent = {
  id: string
  title: string
  isWildfire: boolean
  lon: number
  lat: number
  date: string
  magnitude: number | null
  magnitudeUnit: string | null
  source: string
  sourceUrl: string
}

export function getFires(params: { days?: number; status?: 'open' | 'all' } = {}) {
  const query = new URLSearchParams({
    days: String(params.days ?? 30),
    status: params.status ?? 'open',
  })
  return request<FireEvent[]>(`/api/layers/fires?${query.toString()}`)
}

/* ---------- Hava durumu (weather) ---------- */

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

export function getWeather() {
  return request<WeatherPoint[]>('/api/layers/weather')
}

/* ---------- Uçuşlar (flights) ---------- */

export type Flight = {
  icao24: string
  callsign: string | null
  country: string | null
  lon: number
  lat: number
  altitude: number | null
  velocity: number | null
  heading: number | null
  onGround: boolean
}

export type BoundingBox = {
  lamin: number
  lomin: number
  lamax: number
  lomax: number
}

export function getFlights(bbox?: BoundingBox, limit = 400) {
  const query = new URLSearchParams({ limit: String(limit) })
  if (bbox) {
    query.set(
      'bbox',
      [bbox.lamin, bbox.lomin, bbox.lamax, bbox.lomax].map((v) => v.toFixed(2)).join(','),
    )
  }
  return request<Flight[]>(`/api/layers/flights?${query.toString()}`)
}

/* ---------- İnternet kesintileri (outages) ---------- */

export type OutageEvent = {
  id: string
  locationCode: string
  locationName: string
  /** Ülke merkezi — olayın tam konumu değil. */
  lon: number
  lat: number
  /** POWER_OUTAGE, CABLE_CUT, GOVERNMENT_DIRECTED, ... */
  cause: string
  /** NATIONWIDE, REGIONAL, NETWORK, PLATFORM */
  type: string
  scope: string | null
  description: string | null
  startDate: string
  endDate: string | null
  /** endDate yoksa kesinti hâlâ sürüyor. */
  active: boolean
  linkedUrl: string | null
}

export function getOutages() {
  return request<OutageEvent[]>('/api/layers/outages')
}

/* ---------- AI brifing (Cloudflare Workers AI) ---------- */

export type Briefing = {
  /** Modelin ürettiği kısa brifing metni (madde işaretli düz metin). */
  text: string
  /** Modele verilen veri özeti (şeffaflık için). */
  snapshot: string
}

export function getBriefing(lang: 'tr' | 'en') {
  return request<Briefing>(`/api/briefing?lang=${lang}`)
}