const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS, ...headers },
  })
}

/** Tüm API yanıtları tek zarfla döner: { data, meta } */
export function ok<T>(data: T, meta: Record<string, unknown> = {}): Response {
  return json({ data, meta: { ...meta, servedAt: new Date().toISOString() } })
}

export function fail(message: string, status = 500, extra: Record<string, unknown> = {}): Response {
  return json({ error: { message, ...extra } }, status)
}

export function corsPreflight(): Response {
  return new Response(null, { status: 204, headers: CORS })
}
