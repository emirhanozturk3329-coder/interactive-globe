/**
 * KV tabanlı önbellek (cache) yardımcıları.
 *
 * Amaç: dış API'lere giden istek sayısını düşürmek. Her sağlayıcı (provider)
 * kendi TTL'iyle cache'lenir; cache-hit oranı hedefi %85+.
 *
 * Dayanıklılık kuralları (bir hata tüm isteği düşürmemeli):
 *  - Cache okuması patlarsa (bozuk/kesik kayıt) -> cache yokmuş gibi davran ve
 *    bozuk anahtarı sil.
 *  - Cache yazması patlarsa -> yut, yanıtı etkileme.
 *  - Çok büyük yanıtlar cache'lenmez (KV'ye yazmak pahalı ve gereksiz).
 *  - Yazma `ctx.waitUntil()` ile execution context'e devredilir; yoksa yanıt
 *    dönünce isolate kapanır ve büyük yazmalar yarıda kesilir (bozuk JSON).
 */

export type CachedResult<T> = {
  value: T
  cached: boolean
  cachedAt: string
}

type Envelope<T> = { v: T; at: string }

/**
 * Bu boyuttan büyük yanıtlar cache'lenmez.
 * KV'de değer limiti 25 MB; 8 MB, 10 yıllık arşiv yanıtını (≈3 MB) rahat kapsar.
 */
const MAX_CACHE_BYTES = 8_000_000

/**
 * NOT: Modül seviyesinde "in-flight" promise haritası KULLANILMIYOR.
 *
 * Neden: Cloudflare Workers'ta bir istekte oluşturulan promise başka bir istekte
 * beklenemez ("cross-request promise resolution" kısıtı). Böyle bir harita
 * production'da şu hatayı verir:
 *   "This promise was created by a request that has since ended, so it can never settle."
 *
 * Eşzamanlı istekleri birleştirmek yerine her istek kendi yüklemesini yapar;
 * KV önbelleği (TTL + ctx.waitUntil ile yazıldığı için) sonraki isteği hızlı yanıtlar.
 */

function isEnvelope<T>(value: unknown): value is Envelope<T> {
  if (typeof value !== 'object' || value === null) return false
  const env = value as Record<string, unknown>
  return 'v' in env && env.v !== undefined
}

async function readCache<T>(kv: KVNamespace, key: string): Promise<Envelope<T> | null> {
  try {
    const hit: unknown = await kv.get(key, 'json')
    if (!isEnvelope<T>(hit)) return null
    return hit
  } catch (error) {
    // Bozuk (kesik yazılmış) kayıt: JSON ayrıştırma hatası. Anahtarı temizle ki
    // bir sonraki istek temiz veri yazsın.
    console.warn('[cache] okuma basarisiz, anahtar siliniyor:', key, String(error))
    try {
      await kv.delete(key)
    } catch {
      /* silme de basarisiz olabilir; yoksay */
    }
    return null
  }
}

function writeCache<T>(
  kv: KVNamespace,
  key: string,
  value: T,
  at: string,
  ttlSeconds: number,
  ctx?: ExecutionContext,
): void {
  const payload = JSON.stringify({ v: value, at } satisfies Envelope<T>)
  if (payload.length > MAX_CACHE_BYTES) return

  const ttl = Math.max(60, ttlSeconds)

  // ÖNEMLİ: yazmayı "ateşle-unut" yapmak yerine execution context'e devret.
  // Aksi halde yanıt dönünce isolate kapanır ve büyük yazmalar yarıda kesilir
  // (4094 byte'ta kesik JSON -> sonraki okumada JSON.parse hatası).
  const write = kv.put(key, payload, { expirationTtl: ttl }).catch((error: unknown) => {
    console.warn('[cache] yazma basarisiz:', key, String(error))
  })

  if (ctx) {
    ctx.waitUntil(write)
  } else {
    // Context yoksa (test/CLI) tamamlanmasını bekle.
    void write
  }
}

export async function withCache<T>(
  kv: KVNamespace | undefined,
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
  /** Sonuç geçersizse (ör. her iki uydu da null) cache'e yazılmaz — negatif önbelleği önler. */
  isValid?: (value: T) => boolean,
  ctx?: ExecutionContext,
): Promise<CachedResult<T>> {
  if (kv) {
    const hit = await readCache<T>(kv, key)
    // Şekil doğrulaması: bozuk ama geçerli JSON (ör. yarım dizi) da reddedilir.
    if (hit && (!isValid || isValid(hit.v))) {
      return { value: hit.v, cached: true, cachedAt: hit.at }
    }
  }

  const value = await loader()
  const at = new Date().toISOString()

  if (kv && (!isValid || isValid(value))) {
    writeCache(kv, key, value, at, ttlSeconds, ctx)
  }

  return { value, cached: false, cachedAt: at }
}

/** Yeniden denemeli JSON getirme: 429 ve 5xx'te kısa bekleyip tekrar dener. */
export async function fetchJson<T>(url: string, init?: RequestInit, attempts = 2): Promise<T> {
  let lastError: unknown

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const res = await fetch(url, {
      ...init,
      headers: { Accept: 'application/json', ...(init?.headers ?? {}) },
    })

    if (res.ok) {
      try {
        return (await res.json()) as T
      } catch (error) {
        throw new Error(
          `Upstream JSON gecersiz (${url}): ${error instanceof Error ? error.message : String(error)}`,
        )
      }
    }

    // 429 / 5xx -> gecici kabul et, tekrar dene
    const retryable = res.status === 429 || res.status >= 500
    const body = await res.text().catch(() => '')
    lastError = new Error(
      `Upstream ${res.status} ${res.statusText} - ${url}${body ? ` :: ${body.slice(0, 200)}` : ''}`,
    )

    if (!retryable || attempt === attempts) break
    await new Promise((resolve) => setTimeout(resolve, 400 * attempt))
  }

  throw lastError
}
