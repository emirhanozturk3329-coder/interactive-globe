/**
 * CelesTrak TLE saglayicisi.
 * TLE (Two-Line Element) metni yorunge hesabi icin gereken tek girdidir;
 * konum hesabi tarayicida `satellite.js` ile yapilir (Worker'da degil).
 *
 * NOT: CelesTrak, User-Agent gonderilmemesi durumunda istekleri reddedebiliyor
 * (Cloudflare Workers varsayilan UA'i ile production'da bos yanit donuyordu).
 * Bu yuzden acik bir UA gonderilir, basarisizlikta yedek kaynak denenir.
 */

export type TleBlock = {
  name: string
  line1: string
  line2: string
}

export type TleResponse = {
  iss: TleBlock | null
  tiangong: TleBlock | null
  /** Hata ayiklama icin: hangi kaynak basarili oldu / hatalar. */
  sources?: Record<string, string>
}

const ISS_CATNR = 25544
const TIANGONG_CATNR = 48274

/** CelesTrak ve benzeri servisler UA kontrolu yapar. */
const UA = 'interactive-globe/0.2 (github.com/emirhanozturk3329-coder/interactive-globe)'

function parseTle(text: string): TleBlock | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  const line1 = lines.find((l) => l.startsWith('1 '))
  const line2 = lines.find((l) => l.startsWith('2 '))
  if (!line1 || !line2) return null

  const name = lines.find((l) => !l.startsWith('1 ') && !l.startsWith('2 ')) ?? ''
  return { name: name.trim(), line1, line2 }
}

/** Kaynak 1: CelesTrak GP (NORAD katalog numarasi ile). */
async function fromCelestrak(catnr: number): Promise<TleBlock | null> {
  const res = await fetch(
    `https://celestrak.org/NORAD/elements/gp.php?CATNR=${catnr}&FORMAT=TLE`,
    {
      headers: {
        Accept: 'text/plain',
        'User-Agent': UA,
      },
      // CelesTrak Cloudflare uzerinden yavas yanit verebiliyor; 25 sn taninir.
      signal: AbortSignal.timeout(25_000),
    },
  )
  if (!res.ok) throw new Error(`CelesTrak ${res.status}`)
  const text = await res.text()
  const parsed = parseTle(text)
  if (!parsed) throw new Error(`CelesTrak: TLE ayristirilamadi (${text.length} byte)`)
  return parsed
}

/**
 * Kaynak 1b: CelesTrak "stations" listesi — TEK istekte tum istasyonlar.
 * gp.php iki kez cagirmak yerine bir kez cagirip ISS + Tiangong'u ayiklar.
 */
async function fromCelestrakStations(): Promise<{ iss: TleBlock | null; tiangong: TleBlock | null }> {
  const res = await fetch('https://celestrak.org/NORAD/elements/stations.txt', {
    headers: { Accept: 'text/plain', 'User-Agent': UA },
    signal: AbortSignal.timeout(25_000),
  })
  if (!res.ok) throw new Error(`CelesTrak stations ${res.status}`)

  const text = await res.text()
  const lines = text.split(/\r?\n/).map((l) => l.trim())

  const blocks: TleBlock[] = []
  for (let i = 0; i < lines.length - 2; i++) {
    if (lines[i].startsWith('1 ') && lines[i + 1].startsWith('2 ')) {
      // Baslik satiri bir onceki satirdir (bos degilse).
      const name = i > 0 && !lines[i - 1].startsWith('1 ') ? lines[i - 1] : ''
      blocks.push({ name, line1: lines[i], line2: lines[i + 1] })
      i += 1
    }
  }

  const iss = blocks.find((b) => /ISS|ZARYA/i.test(b.name)) ?? null
  const tiangong = blocks.find((b) => /TIANHE|TIANGONG|CSS/i.test(b.name)) ?? null
  return { iss, tiangong }
}

/** Kaynak 2 (yedek): wheretheiss.at — yalnizca ISS icin. */
async function fromWhereTheIss(): Promise<TleBlock | null> {
  const res = await fetch('https://api.wheretheiss.at/v1/satellites/25544/tles?format=text', {
    headers: { Accept: 'text/plain', 'User-Agent': UA },
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) throw new Error(`wheretheiss.at ${res.status}`)
  const text = await res.text()
  const parsed = parseTle(text)
  if (!parsed) return null
  return { ...parsed, name: parsed.name || 'ISS (ZARYA)' }
}

export async function fetchTleSet(): Promise<TleResponse> {
  const sources: Record<string, string> = {}

  // 1) TEK istekte iki uydu denemesi (stations.txt) — en verimli yol.
  try {
    const stations = await fromCelestrakStations()
    if (stations.iss || stations.tiangong) {
      if (stations.iss) sources.iss = 'celestrak:stations.txt'
      if (stations.tiangong) sources.tiangong = 'celestrak:stations.txt'
      if (stations.iss && stations.tiangong) {
        return { iss: stations.iss, tiangong: stations.tiangong, sources }
      }
      // Biri eksikse digerini ayrica deneyecegiz.
      const [iss, tiangong] = await Promise.all([
        stations.iss ? Promise.resolve(stations.iss) : fromCelestrak(ISS_CATNR).catch(() => null),
        stations.tiangong
          ? Promise.resolve(stations.tiangong)
          : fromCelestrak(TIANGONG_CATNR).catch(() => null),
      ])
      return { iss, tiangong, sources }
    }
    sources.stations = 'stations.txt: uydu bulunamadi'
  } catch (error) {
    sources.stations = `stations.txt: ${error instanceof Error ? error.message : String(error)}`
  }

  // 2) Yedek yol: tek tek GP + ISS icin wheretheiss.at
  async function get(
    key: string,
    primary: () => Promise<TleBlock | null>,
    fallback?: () => Promise<TleBlock | null>,
  ): Promise<TleBlock | null> {
    try {
      const value = await primary()
      if (value) {
        sources[key] = 'celestrak:gp'
        return value
      }
      sources[key] = 'celestrak: bos yanit'
    } catch (error) {
      sources[key] = `celestrak: ${error instanceof Error ? error.message : String(error)}`
    }

    if (fallback) {
      try {
        const value = await fallback()
        if (value) {
          sources[key] = `${sources[key]} -> yedek basarili`
          return value
        }
      } catch (error) {
        sources[key] = `${sources[key]} | yedek: ${error instanceof Error ? error.message : String(error)}`
      }
    }

    return null
  }

  const iss = await get('iss', () => fromCelestrak(ISS_CATNR), fromWhereTheIss)
  const tiangong = await get('tiangong', () => fromCelestrak(TIANGONG_CATNR))

  return { iss, tiangong, sources }
}
