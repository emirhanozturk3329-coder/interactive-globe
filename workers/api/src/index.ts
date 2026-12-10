import { withCache } from './cache'
import { corsPreflight, fail, json, ok } from './http'
import { earthquakeCacheWindow } from './lib/cache-window'
import { runOutagePushCheck } from './lib/push-cron'
import { removeSubscription, saveSubscription } from './lib/push-store'
import { REGIONS, type PushRule, type RegionId } from './lib/watch-rules'
import {
  BRIEFING_MODEL,
  buildSnapshot,
  generateBriefing,
  type BriefingLang,
} from './providers/briefing'
import { fetchTleSet } from './providers/celestrak'
import { fetchFinance } from './providers/finance'
import { fetchFires } from './providers/fires'
import { fetchFlights, WORLD_BBOX } from './providers/flights'
import { fetchNews, type NewsTopic } from './providers/news'
import {
  fetchOutageLocation,
  fetchOutages,
  type OutageEvent,
  type OutageLocation,
} from './providers/radar'
import { fetchEarthquakes } from './providers/usgs'
import { fetchWeather } from './providers/weather'

export interface Env {
  CACHE?: KVNamespace
  ENVIRONMENT?: string
  /** Cloudflare Radar API token'ı (wrangler secret). Yoksa kesinti katmanı 503 döner. */
  CLOUDFLARE_RADAR_TOKEN?: string
  /** Workers AI binding (wrangler.toml [ai]). Yoksa brifing 503 döner. */
  AI?: Ai
  /** Web Push VAPID anahtarları (wrangler secret). Yoksa push uçları 503 döner. */
  VAPID_PUBLIC_KEY?: string
  VAPID_PRIVATE_KEY?: string
  /** VAPID `sub` alanı (mailto: veya https:). */
  VAPID_SUBJECT?: string
}

const VERSION = '0.6.0'
const DAY = 24 * 60 * 60 * 1000

type Ctx = { env: Env; url: URL; request: Request; ctx: ExecutionContext }

type SubscribeInput = {
  endpoint: string
  keys: { p256dh: string; auth: string }
  rules: PushRule[]
  lang: 'tr' | 'en'
  createdAt: number
}

/**
 * Abonelik isteği gövdesini doğrular.
 *
 * Güvenlik sınırı: endpoint ve anahtarlar istemciden gelir. Push servisi
 * olmayan bir adrese mesaj göndermeyi engellemek için yalnızca https kabul
 * edilir ve boyut sınırı konur.
 */
function parseSubscriptionBody(body: unknown): { value: SubscribeInput } | { error: string } {
  if (typeof body !== 'object' || body === null) return { error: 'Govde nesne olmali.' }
  const b = body as Record<string, unknown>

  const endpoint = b.endpoint
  if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || endpoint.length > 2000) {
    return { error: 'Gecersiz endpoint (https olmali).' }
  }

  const keys = b.keys as Record<string, unknown> | undefined
  const p256dh = keys?.p256dh
  const auth = keys?.auth
  if (typeof p256dh !== 'string' || p256dh.length < 40 || p256dh.length > 200) {
    return { error: 'Gecersiz p256dh anahtari.' }
  }
  if (typeof auth !== 'string' || auth.length < 10 || auth.length > 100) {
    return { error: 'Gecersiz auth anahtari.' }
  }

  if (!Array.isArray(b.rules) || b.rules.length === 0) {
    return { error: 'En az bir kural gerekli.' }
  }
  if (b.rules.length > 10) return { error: 'En fazla 10 kural.' }

  const rules: PushRule[] = []
  for (const raw of b.rules) {
    if (typeof raw !== 'object' || raw === null) return { error: 'Gecersiz kural.' }
    const r = raw as Record<string, unknown>
    const region = r.region
    const minMag = r.minMag
    if (typeof region !== 'string' || !(region in REGIONS)) {
      return { error: `Gecersiz bolge: ${String(region)}` }
    }
    if (typeof minMag !== 'number' || !Number.isFinite(minMag) || minMag < 0 || minMag > 10) {
      return { error: 'Gecersiz minMag (0-10).' }
    }
    rules.push({ region: region as RegionId, minMag })
  }

  const lang: 'tr' | 'en' = b.lang === 'en' ? 'en' : 'tr'

  return {
    value: {
      endpoint,
      keys: { p256dh, auth },
      rules,
      lang,
      createdAt: typeof b.createdAt === 'number' ? b.createdAt : Date.now(),
    },
  }
}

type Route = {
  method: 'GET' | 'POST'
  path: string
  handler: (ctx: Ctx) => Promise<Response>
}

/** Sorgu parametresini sayiya cevirir; gecersizse varsayilana doner. */
function num(value: string | null, fallback: number): number {
  if (!value) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

const routes: Route[] = [
  {
    method: 'GET',
    path: '/api/health',
    handler: async ({ env }) =>
      ok({
        status: 'ok',
        version: VERSION,
        environment: env.ENVIRONMENT ?? 'unknown',
        cache: env.CACHE ? 'kv' : 'disabled',
      }),
  },

  {
    method: 'GET',
    path: '/api/earthquakes',
    handler: async ({ env, url, ctx }) => {
      const now = Date.now()
      const from = num(url.searchParams.get('from'), now - DAY)
      const to = num(url.searchParams.get('to'), now)
      const minmag = clamp(num(url.searchParams.get('minmag'), 2.5), 0, 10)
      // USGS tek istekte en fazla 20.000 olay dondurur.
      const limit = clamp(num(url.searchParams.get('limit'), 800), 1, 20000)

      if (to <= from) return fail('Gecersiz zaman araligi (invalid time range).', 400)

      // Tarih donusumu RangeError verebilir (cok eski/gecersiz ms). 400 dondur, 500 degil.
      if (!Number.isFinite(from) || !Number.isFinite(to)) {
        return fail('Gecersiz tarih parametresi (invalid date).', 400)
      }
      const MIN_MS = Date.UTC(1900, 0, 1)
      if (from < MIN_MS) {
        return fail('USGS arsivi 1900 oncesini desteklemiyor.', 400, { minFrom: MIN_MS })
      }
      if (to > now + 86_400_000) {
        return fail('Bitis tarihi gelecekte olamaz.', 400)
      }

      // Cache penceresi/TTL hesabı lib/cache-window.ts içinde (saf, test edilebilir).
      const win = earthquakeCacheWindow({ from, to, minmag, limit, now })

      const result = await withCache(
        env.CACHE,
        `eq:v2:${win.cacheFrom}:${win.cacheTo}:${minmag}:${win.cacheLimit}`,
        win.ttlSeconds,
        () =>
          fetchEarthquakes({
            from: win.cacheFrom,
            to: win.cacheTo,
            minmag,
            limit: win.cacheLimit,
          }),
        (value) => Array.isArray(value),
        ctx,
      )

      // Genis pencereyi indirdiysek istenen araliga geri suz.
      const items = win.needsFilter
        ? result.value.filter((q) => q.time >= from && q.time <= to).slice(0, limit)
        : result.value

      return ok(items, {
        source: 'USGS',
        cached: result.cached,
        cachedAt: result.cachedAt,
        window: { from, to },
        minmag,
      })
    },
  },

  {
    method: 'GET',
    path: '/api/orbit/tle',
    handler: async ({ env, ctx }) => {
      // v3: UA duzeltmesi sonrasi yeni anahtar (eski anahtarlar bos sonuc icerebilir).
      const result = await withCache(
        env.CACHE,
        'tle:v3',
        3600,
        fetchTleSet,
        (value) => Boolean(value.iss || value.tiangong),
        ctx,
      )
      return ok(result.value, {
        source: 'CelesTrak',
        cached: result.cached,
        cachedAt: result.cachedAt,
        // Hata ayiklama: hangi kaynak kullanildi / ne hata verdi.
        sources: result.value.sources,
      })
    },
  },

  {
    method: 'GET',
    path: '/api/finance',
    handler: async ({ env, ctx }) => {
      const result = await withCache(env.CACHE, 'finance:v2', 900, fetchFinance, undefined, ctx)
      return ok(result.value, {
        source: 'Frankfurter + CoinPaprika',
        cached: result.cached,
        cachedAt: result.cachedAt,
      })
    },
  },

  {
    method: 'GET',
    path: '/api/news',
    handler: async ({ env, url, ctx }) => {
      const raw = url.searchParams.get('topic') ?? 'world'
      const topic: NewsTopic =
        raw === 'technology' || raw === 'science' ? raw : 'world'

      const result = await withCache(
        env.CACHE,
        `news:${topic}:v1`,
        1800,
        () => fetchNews(topic),
        undefined,
        ctx,
      )
      return ok(result.value, {
        source: 'RSS',
        topic,
        cached: result.cached,
        cachedAt: result.cachedAt,
      })
    },
  },

  // ---- Faz 3: ek veri katmanları ----

  {
    method: 'GET',
    path: '/api/layers/fires',
    handler: async ({ env, url, ctx }) => {
      const days = clamp(num(url.searchParams.get('days'), 30), 1, 365)
      const status = url.searchParams.get('status') === 'all' ? 'all' : 'open'

      const result = await withCache(
        env.CACHE,
        `fires:${days}:${status}:v1`,
        1800, // 30 dk
        () => fetchFires(days, status),
        (value) => Array.isArray(value) && value.length > 0,
        ctx,
      )

      return ok(result.value, {
        source: 'NASA EONET',
        count: Array.isArray(result.value) ? result.value.length : 0,
        days,
        status,
        cached: result.cached,
        cachedAt: result.cachedAt,
      })
    },
  },

  {
    method: 'GET',
    path: '/api/layers/weather',
    handler: async ({ env, ctx }) => {
      const result = await withCache(
        env.CACHE,
        'weather:v1',
        600, // 10 dk
        fetchWeather,
        (value) => Array.isArray(value) && value.length > 0,
        ctx,
      )

      return ok(result.value, {
        source: 'Open-Meteo',
        count: Array.isArray(result.value) ? result.value.length : 0,
        cached: result.cached,
        cachedAt: result.cachedAt,
      })
    },
  },

  {
    method: 'GET',
    path: '/api/layers/outages',
    handler: async ({ env, ctx }) => {
      const token = env.CLOUDFLARE_RADAR_TOKEN
      if (!token) {
        // Token yoksa upstream'i hiç denemeden açık bir yanıt dön.
        return fail(
          'İnternet kesintisi katmanı yapılandırılmamış: CLOUDFLARE_RADAR_TOKEN tanımlı değil.',
          503,
          { path: '/api/layers/outages', kind: 'unconfigured', available: false },
        )
      }

      // Radar yanıtı koordinat içermez; ülke merkezleri ayrı uç noktadan gelir.
      // Ülke konumları pratikte değişmez -> 7 gün cache (KV ücretsiz kotasını korur).
      const resolveLocation = async (code: string): Promise<OutageLocation | null> => {
        const result = await withCache<OutageLocation | null>(
          env.CACHE,
          `radar:loc:${code}`,
          7 * 24 * 60 * 60,
          () => fetchOutageLocation(code, token),
          // null = çözülemedi; cache'leme ki bir sonraki istek tekrar denesin.
          (value) => value !== null,
          ctx,
        )
        return result.value
      }

      const result = await withCache(
        env.CACHE,
        'outages:30d:v1',
        3600, // 60 dk — kesintiler yavaş değişir
        () => fetchOutages(token, resolveLocation, '30d'),
        (value) => Array.isArray(value),
        ctx,
      )

      const items = result.value
      return ok(items, {
        source: 'Cloudflare Radar',
        count: items.length,
        active: items.filter((o) => o.active).length,
        window: '30d',
        cached: result.cached,
        cachedAt: result.cachedAt,
      })
    },
  },

  {
    method: 'GET',
    path: '/api/briefing',
    handler: async ({ env, url, ctx }) => {
      const ai = env.AI
      if (!ai) {
        // Binding yoksa upstream'i denemeden açık yanıt dön.
        return fail('AI brifingi yapılandırılmamış: AI binding tanımlı değil.', 503, {
          path: '/api/briefing',
          kind: 'unconfigured',
          available: false,
        })
      }

      const raw = url.searchParams.get('lang')
      const lang: BriefingLang = raw === 'en' ? 'en' : 'tr'
      const now = Date.now()

      // Girdi verisi: katmanlarla aynı sağlayıcılar, ayrı anahtar + uzun TTL.
      // Panel 30 dk'da bir yenilenir; upstream'e gereksiz yük binmesin.
      const [quakes, fires, weather] = await Promise.all([
        withCache(
          env.CACHE,
          'brief:eq:v1',
          900,
          () => fetchEarthquakes({ from: now - DAY, to: now, minmag: 2.5, limit: 2000 }),
          (value) => Array.isArray(value),
          ctx,
        ),
        withCache(
          env.CACHE,
          'brief:fires:v1',
          1800,
          () => fetchFires(30, 'open'),
          (value) => Array.isArray(value),
          ctx,
        ),
        withCache(env.CACHE, 'brief:weather:v1', 1800, fetchWeather, undefined, ctx),
      ])

      // Kesintiler isteğe bağlı: Radar token'ı yoksa brifing yine çalışsın.
      let outages: OutageEvent[] = []
      const token = env.CLOUDFLARE_RADAR_TOKEN
      if (token) {
        const resolveLocation = async (code: string): Promise<OutageLocation | null> => {
          const result = await withCache<OutageLocation | null>(
            env.CACHE,
            `radar:loc:${code}`,
            7 * 24 * 60 * 60,
            () => fetchOutageLocation(code, token),
            (value) => value !== null,
            ctx,
          )
          return result.value
        }

        const result = await withCache(
          env.CACHE,
          'brief:outages:v1',
          1800,
          () => fetchOutages(token, resolveLocation, '30d'),
          (value) => Array.isArray(value),
          ctx,
        )
        outages = result.value
      }

      const snapshot = buildSnapshot(
        { quakes: quakes.value, fires: fires.value, outages, weather: weather.value },
        lang,
        now,
      )

      const result = await withCache(
        env.CACHE,
        `briefing:${lang}:v1`,
        1800, // 30 dk — veri de bu sıklıkta yenileniyor
        async () => ({ text: await generateBriefing(ai, snapshot, lang), snapshot }),
        (value) => typeof value?.text === 'string' && value.text.length > 0,
        ctx,
      )

      return ok(result.value, {
        source: 'Cloudflare Workers AI',
        model: BRIEFING_MODEL,
        lang,
        cached: result.cached,
        cachedAt: result.cachedAt,
      })
    },
  },

  {
    method: 'GET',
    path: '/api/push/key',
    handler: async ({ env }) => {
      // İstemci bu anahtarı pushManager.subscribe() içinde kullanır.
      if (!env.VAPID_PUBLIC_KEY) {
        return fail('Push bildirimi yapılandırılmamış: VAPID anahtarı yok.', 503, {
          kind: 'unconfigured',
          available: false,
        })
      }
      return ok({ publicKey: env.VAPID_PUBLIC_KEY }, { source: 'VAPID' })
    },
  },

  {
    method: 'POST',
    path: '/api/push/subscribe',
    handler: async ({ env, request }) => {
      if (!env.CACHE) {
        return fail('Abonelik için CACHE (KV) binding gerekli.', 503, { kind: 'unconfigured' })
      }

      let body: unknown
      try {
        body = await request.json()
      } catch {
        return fail('Gecersiz JSON.', 400)
      }

      const parsed = parseSubscriptionBody(body)
      if ('error' in parsed) return fail(parsed.error, 400)

      const { count } = await saveSubscription(env.CACHE, parsed.value)
      return ok({ subscribed: true, count }, { source: 'KV' })
    },
  },

  {
    method: 'POST',
    path: '/api/push/unsubscribe',
    handler: async ({ env, request }) => {
      if (!env.CACHE) return fail('CACHE binding gerekli.', 503, { kind: 'unconfigured' })

      let body: { endpoint?: unknown }
      try {
        body = (await request.json()) as { endpoint?: unknown }
      } catch {
        return fail('Gecersiz JSON.', 400)
      }
      if (typeof body.endpoint !== 'string' || body.endpoint.length < 10) {
        return fail('endpoint gerekli.', 400)
      }

      const { count } = await removeSubscription(env.CACHE, body.endpoint)
      return ok({ unsubscribed: true, count }, { source: 'KV' })
    },
  },

  {
    method: 'GET',
    path: '/api/layers/flights',
    handler: async ({ env, url, ctx }) => {
      // DURUM (4 Ara 2026): Ücretsiz ADS-B kaynaklarının hiçbiri Cloudflare
      // Worker'larından erişilebilir değil:
      //   OpenSky → bağlantı zaman aşımı (522)
      //   adsb.fi / airplanes.live → 403 (veri merkezi IP engeli)
      //   adsb.lol → 429 (kota tükenmiş, ratelimit-remaining: 0)
      //   ücretsiz CORS proxy'leri → 403/429/522
      // Bu yüzden uzun bir zaman aşımı beklemek yerine açık bir 503 dönüyoruz.
      // Kaynak erişilebilir hale gelirse FLIGHTS_ENABLED = true yapılması yeterli.
      const FLIGHTS_ENABLED = false

      if (!FLIGHTS_ENABLED) {
        return fail(
          'Uçuş verisi şu an alınamıyor: ücretsiz ADS-B kaynakları bu sunucudan erişilemiyor.',
          503,
          { path: '/api/layers/flights', kind: 'unavailable', available: false },
        )
      }

      // bbox: lamin,lomin,lamax,lomax (verilmezse dünya geneli)
      const raw = url.searchParams.get('bbox')
      let bbox = WORLD_BBOX

      if (raw) {
        const parts = raw.split(',').map(Number)
        if (parts.length === 4 && parts.every(Number.isFinite)) {
          const [lamin, lomin, lamax, lomax] = parts
          // Geçersiz kutu -> dünya geneline düş.
          if (lamax > lamin && lomax > lomin) {
            bbox = {
              lamin: clamp(lamin, -90, 90),
              lomin: clamp(lomin, -180, 180),
              lamax: clamp(lamax, -90, 90),
              lomax: clamp(lomax, -180, 180),
            }
          }
        }
      }

      const limit = clamp(num(url.searchParams.get('limit'), 400), 1, 1200)
      // bbox'ı ~1 dereceye yuvarla: aynı görünüm için cache paylaşımı.
      const key = [
        Math.round(bbox.lamin),
        Math.round(bbox.lomin),
        Math.round(bbox.lamax),
        Math.round(bbox.lomax),
      ].join(',')

      const result = await withCache(
        env.CACHE,
        `flights:${key}:${limit}:v1`,
        60, // 60 sn — uçuşlar hızlı değişir, OpenSky yavaş
        () => fetchFlights(bbox, limit),
        (value) => Array.isArray(value) && value.length > 0,
        ctx,
      )

      return ok(result.value, {
        source: 'adsb.fi',
        count: Array.isArray(result.value) ? result.value.length : 0,
        bbox,
        cached: result.cached,
        cachedAt: result.cachedAt,
      })
    },
  },
]
// /api/query — BİLİNÇLİ OLARAK KAPSAM DIŞI (Faz 4b).
//
// Neden yapılmadı (tezde savunulan gerekçe):
//   Brifing yalnızca İSTATİSTİK özet ile besleniyor (44 deprem, en büyük M5.6...).
//   Serbest bir soruya güvenilir cevap için tek tek kayıtlar (yer adları, tarihler)
//   modele verilmek zorunda; bu token maliyetini artırıyor ve modelin verilmeyen
//   ayrıntıyı uydurma riskini yükseltiyor. Projenin temel ilkesi "uydurma veri yok"
//   olduğu için özellik eklemek yerine kapsam dışı bırakmak seçildi.
//
// 501 yerine 410 (Gone) dönüyoruz: "bu uç nokta hiç var olmayacak" demek değil,
// "bu sürümde sunulmuyor" demek.
const OUT_OF_SCOPE: Record<string, { message: string; reason: string }> = {
  '/api/query': {
    message: 'Doğal dil sorgu bu sürümde sunulmuyor.',
    reason:
      'Serbest soruya güvenilir cevap üretmek için modele ham kayıtlar verilmesi gerekir; ' +
      'bu, uydurma riskini artırdığı için "yalnızca gerçek veri" ilkesiyle çelişiyor. ' +
      'Yerine /api/briefing (kural tabanlı özet) sunuluyor.',
  },
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') return corsPreflight()

    try {
      for (const route of routes) {
        if (route.path === url.pathname && route.method === request.method) {
          return await route.handler({ env, url, request, ctx })
        }
      }

      const outOfScope = OUT_OF_SCOPE[url.pathname]
      if (outOfScope) {
        return fail(outOfScope.message, 410, {
          path: url.pathname,
          kind: 'out-of-scope',
          reason: outOfScope.reason,
          alternative: '/api/briefing',
        })
      }

      if (url.pathname === '/api') {
        return json({
          data: {
            version: VERSION,
            routes: routes.map((r) => `${r.method} ${r.path}`),
            outOfScope: Object.keys(OUT_OF_SCOPE),
          },
        })
      }

      return fail('Bulunamadi (not found).', 404, { path: url.pathname })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Bilinmeyen hata'
      // Logla: wrangler dev ve uretim loglarinda gorunur (onceden sessizce 500 donuyordu).
      console.error(`[api] ${url.pathname} basarisiz:`, message, error instanceof Error ? error.stack : '')

      // Upstream kaynakli hatalari ayirt et: kullaniciya sebep gosterilir.
      const isUpstream = /^Upstream /.test(message)
      return fail(message, isUpstream ? 502 : 500, {
        path: url.pathname,
        kind: isUpstream ? 'upstream' : 'internal',
      })
    }
  },

  /**
   * Cloudflare Cron Trigger — arka plan bildirim kontrolü (wrangler.toml [triggers]).
   * Ücretsiz planda 10 dakikalık aralık → ~144 KV yazması/gün (kotanın ~%14'ü).
   */
  async scheduled(
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<void> {
    ctx.waitUntil(
      runOutagePushCheck(env, (query) => fetchEarthquakes(query)).then((result) => {
        // Gözlemlenebilirlik: wrangler tail / dashboard loglarında görünür.
        console.log('[cron] push kontrolu:', JSON.stringify(result))
      }),
    )
  },
} satisfies ExportedHandler<Env>
