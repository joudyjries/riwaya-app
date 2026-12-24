import type { MiddlewareHandler } from 'hono'
import type { ApiEnv } from '../../types/env'
import { ApiError } from '../../errors/api-error'
import { authConfig } from './config'
import { safeEqual } from './tokens'

const multipartUploadPaths = new Set(['/api/v1/admin/templates/upload-image'])

export const protectAuthRequests: MiddlewareHandler<ApiEnv> = async (c, next) => {
  c.header('Cache-Control', 'no-store')
  c.header('Referrer-Policy', 'no-referrer')
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const config = authConfig(c.env), allowed = new Set([config.appOrigin, ...c.get('runtimeConfig').allowedOrigins].filter((origin) => origin !== '*'))
    const origin = c.req.header('Origin')
    if (!origin || !allowed.has(origin) || c.req.header('Sec-Fetch-Site') === 'cross-site') throw new ApiError('ORIGIN_REJECTED', 'This request origin is not allowed.', 403)
    const contentType = c.req.header('Content-Type') ?? ''
    if (multipartUploadPaths.has(c.req.path)) {
      if (!/^multipart\/form-data(?:;|$)/i.test(contentType)) throw new ApiError('CONTENT_TYPE_REQUIRED', 'Multipart form data is required.', 415)
    } else if (!/^application\/json(?:;|$)/i.test(contentType)) {
      throw new ApiError('CONTENT_TYPE_REQUIRED', 'JSON content is required.', 415)
    }
    const auth = c.get('auth'), header = c.req.header('X-Riwaya-CSRF') ?? ''
    const publicFlow = ['/login', '/activate', '/reset-password', '/forgot-password', '/token-status'].some((path) => c.req.path === `/api/v1/auth${path}`)
    if (publicFlow ? header !== '1' : !auth || !safeEqual(header, auth.csrfToken)) throw new ApiError('CSRF_REJECTED', 'Refresh the page before trying again.', 403)
  }
  await next()
}
