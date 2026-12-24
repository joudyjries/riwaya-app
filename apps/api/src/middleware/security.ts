import type { MiddlewareHandler } from 'hono'
import { secureHeaders } from 'hono/secure-headers'

import { isLocalDocsAllowed } from '@/modules/docs/docs.routes'
import type { ApiEnv } from '@/types/env'

const apiSecurityHeaders = secureHeaders({
  contentSecurityPolicy: { defaultSrc: ["'none'"] },
  crossOriginEmbedderPolicy: false,
})

const localDocsSecurityHeaders = secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'none'"],
    scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
    styleSrc: ["'self'", 'https://cdn.jsdelivr.net', "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:', 'https://cdn.jsdelivr.net'],
    fontSrc: ["'self'", 'https://cdn.jsdelivr.net'],
    connectSrc: ["'self'"],
    baseUri: ["'none'"],
    formAction: ["'none'"],
    frameAncestors: ["'none'"],
  },
  crossOriginEmbedderPolicy: false,
})

const mediaSecurityHeaders = secureHeaders({
  contentSecurityPolicy: { defaultSrc: ["'none'"] },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: 'same-site',
})

export const securityHeaders: MiddlewareHandler<ApiEnv> = (c, next) => {
  if ((c.req.path === '/docs' || c.req.path === '/docs/') && isLocalDocsAllowed(c.get('runtimeConfig').environment, c.req.url)) {
    return localDocsSecurityHeaders(c, next)
  }
  if (c.req.path.startsWith('/api/v1/media/')) {
    return mediaSecurityHeaders(c, next)
  }
  return apiSecurityHeaders(c, next)
}
