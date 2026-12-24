import { Hono, type MiddlewareHandler } from 'hono'

import type { ApiEnv } from '@/types/env'
import { failure } from '@/utils/response'
import { buildOpenApiDocument } from './openapi.spec'
import { createSwaggerMiddleware, renderSwaggerInitScript } from './swagger-ui'

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])

export function isLocalDocsAllowed(environment: string, requestUrl: string): boolean {
  if (environment !== 'local') return false
  try {
    return loopbackHosts.has(new URL(requestUrl).hostname)
  } catch {
    return false
  }
}

const requireLocalDocs: MiddlewareHandler<ApiEnv> = async (c, next) => {
  if (!isLocalDocsAllowed(c.get('runtimeConfig').environment, c.req.url)) {
    return failure(c, { code: 'NOT_FOUND', message: 'The requested API route was not found.' }, 404)
  }
  c.header('Cache-Control', 'no-store')
  await next()
}

export const docsRoutes = new Hono<ApiEnv>()

docsRoutes.get('/docs', requireLocalDocs, createSwaggerMiddleware())

docsRoutes.get('/docs/init.js', requireLocalDocs, (c) => c.body(renderSwaggerInitScript(), 200, { 'Content-Type': 'application/javascript; charset=utf-8' }))

docsRoutes.get('/openapi.json', requireLocalDocs, (c) => c.json(buildOpenApiDocument(new URL(c.req.url).origin)))
