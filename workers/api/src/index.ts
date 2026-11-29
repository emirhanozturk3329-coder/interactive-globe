import { corsPreflight, fail, json, ok } from './http'

export interface Env {
  CACHE?: KVNamespace
  ENVIRONMENT?: string
}

const VERSION = '0.1.0'

type Ctx = { env: Env; url: URL; request: Request }

type Route = {
  method: 'GET' | 'POST'
  path: string
  handler: (ctx: Ctx) => Promise<Response>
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
]

// Henüz yazılmamış uç noktalar (endpoint). Faz 1+ için sözleşme burada görünür.
const PLANNED = [
  '/api/earthquakes',
  '/api/orbit/tle',
  '/api/finance',
  '/api/news',
  '/api/layers/flights',
  '/api/layers/fires',
  '/api/layers/weather',
  '/api/layers/outages',
  '/api/briefing',
  '/api/query',
]

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') return corsPreflight()

    try {
      for (const route of routes) {
        if (route.path === url.pathname && route.method === request.method) {
          return await route.handler({ env, url, request })
        }
      }

      if (PLANNED.includes(url.pathname)) {
        return fail('Bu uç nokta (endpoint) henüz hazır değil.', 501, {
          path: url.pathname,
          plan: 'Faz 1+',
        })
      }

      if (url.pathname === '/api') {
        return json({
          data: {
            version: VERSION,
            routes: routes.map((r) => `${r.method} ${r.path}`),
            planned: PLANNED,
          },
        })
      }

      return fail('Bulunamadı (not found).', 404, { path: url.pathname })
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Bilinmeyen hata', 500)
    }
  },
} satisfies ExportedHandler<Env>
