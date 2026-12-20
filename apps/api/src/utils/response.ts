import type { AppContext } from '@/types/api'
import type { ContentfulStatusCode } from 'hono/utils/http-status'

function meta(c: AppContext) {
  return { requestId: c.get('requestId'), apiVersion: c.get('runtimeConfig').apiVersion }
}

export function success<T>(c: AppContext, data: T, status: ContentfulStatusCode = 200) {
  return c.json({ success: true as const, data, meta: meta(c) }, status)
}

export function failure(c: AppContext, error: { code: string; message: string; details?: unknown }, status: ContentfulStatusCode = 400) {
  return c.json({ success: false as const, error, meta: meta(c) }, status)
}
