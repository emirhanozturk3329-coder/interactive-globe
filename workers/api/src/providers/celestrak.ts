/**
 * CelesTrak TLE saglayicisi.
 * TLE (Two-Line Element) metni yorunge hesabi icin gereken tek girdidir;
 * konum hesabi tarayicida `satellite.js` ile yapilir (Worker'da degil).
 */

export type TleBlock = {
  name: string
  line1: string
  line2: string
}

export type TleResponse = {
  iss: TleBlock | null
  tiangong: TleBlock | null
}

const ISS_CATNR = 25544
const TIANGONG_CATNR = 48274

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

async function fetchTle(catnr: number): Promise<TleBlock | null> {
  const res = await fetch(
    `https://celestrak.org/NORAD/elements/gp.php?CATNR=${catnr}&FORMAT=TLE`,
    { headers: { Accept: 'text/plain' } },
  )
  if (!res.ok) throw new Error(`CelesTrak ${res.status}`)
  return parseTle(await res.text())
}

export async function fetchTleSet(): Promise<TleResponse> {
  const iss = await fetchTle(ISS_CATNR).catch(() => null)
  const tiangong = await fetchTle(TIANGONG_CATNR).catch(() => null)
  return { iss, tiangong }
}
