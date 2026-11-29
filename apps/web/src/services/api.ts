/**
 * API istemcisi (client). Tüm çağrılar kendi Worker'ımıza gider.
 * Geliştirmede Vite proxy'si (/api → localhost:8787) devreye girer.
 */

const BASE = import.meta.env.VITE_API_BASE ?? ''

export type ApiEnvelope<T> = {
  data: T
  meta: { servedAt: string } & Record<string, unknown>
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

export type Health = {
  status: string
  version: string
  environment: string
  cache: string
}

export function getHealth() {
  return request<Health>('/api/health')
}
