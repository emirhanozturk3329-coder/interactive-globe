/**
 * KV tabanli onbellek (cache) yardimcilari.
 *
 * Amac: dis API'lere giden istek sayisini dusurmek. Her saglayici (provider)
 * kendi TTL'iyle cache'lenir; cache-hit orani hedefi %85+.
 */

export type CachedResult<T> = {
  value: T
  cached: boolean
  cachedAt: string
}

type Envelope<T> = { v: T; at: string }

export async function withCache<T>(
  kv: KVNamespace | undefined,
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
  /** Sonuç geçersizse (ör. her iki uydu da null) cache'e yazılmaz — negatif önbelleği önler. */
  isValid?: (value: T) => boolean,
): Promise<CachedResult<T>> {
  if (kv) {
    const hit = (await kv.get(key, 'json')) as Envelope<T> | null
    if (hit && hit.v !== undefined) {
      return { value: hit.v, cached: true, cachedAt: hit.at }
    }
  }

  const value = await loader()
  const envelope: Envelope<T> = { v: value, at: new Date().toISOString() }

  if (kv && (!isValid || isValid(value))) {
    const ttl = Math.max(60, ttlSeconds)
    // Cache yazimi yaniti geciktirmesin diye beklenmez.
    void kv.put(key, JSON.stringify(envelope), { expirationTtl: ttl })
  }

  return { value, cached: false, cachedAt: envelope.at }
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { Accept: 'application/json', ...(init?.headers ?? {}) },
  })
  if (!res.ok) {
    throw new Error(`Upstream ${res.status} ${res.statusText} - ${url}`)
  }
  return (await res.json()) as T
}
