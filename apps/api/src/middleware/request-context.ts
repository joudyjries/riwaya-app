import type { MiddlewareHandler } from 'hono'

import { getRuntimeConfig } from '@/config/env'
import type { ApiEnv } from '@/types/env'

export const requestContext: MiddlewareHandler<ApiEnv> = async (c, next) => {
  const requestId = c.req.header('X-Request-ID')?.trim() || crypto.randomUUID()
  c.set('requestId', requestId)
  c.set('runtimeConfig', getRuntimeConfig(c.env))
  c.header('X-Request-ID', requestId)
  const startedAt = Date.now()
  await next()
  console.log(JSON.stringify({ requestId, method: c.req.method, path: c.req.path, status: c.res.status, durationMs: Date.now() - startedAt }))
}
