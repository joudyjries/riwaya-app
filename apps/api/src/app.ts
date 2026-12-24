import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { bodyLimit } from 'hono/body-limit'

import { ApiError } from '@/errors/api-error'
import { corsMiddleware } from '@/middleware/cors'
import { requestContext } from '@/middleware/request-context'
import { securityHeaders } from '@/middleware/security'
import { healthRoutes } from '@/routes/health.routes'
import type { ApiEnv } from '@/types/env'
import { failure } from '@/utils/response'
import { authRoutes } from '@/modules/auth/auth.routes'
import { accountsRoutes } from '@/modules/auth/accounts.routes'
import { adminTemplatesRoutes, publicTemplatesRoutes, templateMediaRoutes } from '@/modules/templates/templates.routes'
import { adminCategoriesRoutes, publicCategoriesRoutes } from '@/modules/categories/categories.routes'
import { adminOrdersRoutes, publicOrdersRoutes } from '@/modules/orders/orders.routes'
import { docsRoutes } from '@/modules/docs/docs.routes'

export const app = new Hono<ApiEnv>()

const createBodyLimit = (maxSize: number) => bodyLimit({ maxSize, onError: (c) => failure(c, { code: 'BODY_TOO_LARGE', message: 'The request body is too large.' }, 413) })
const defaultBodyLimit = createBodyLimit(32_768)
const publicOrderBodyLimit = createBodyLimit(65_536)
const bulkImportBodyLimit = createBodyLimit(524_288)
const imageUploadBodyLimit = createBodyLimit(6_291_456)

app.use('*', requestContext)
app.use('*', corsMiddleware)
app.use('*', securityHeaders)
app.use('/api/v1/orders', publicOrderBodyLimit)
for (const path of ['/api/v1/auth/*', '/api/v1/admin/*', '/api/v1/customer/*']) {
  app.use(path, (c, next) => {
    if (c.req.path === '/api/v1/admin/templates/upload-image') return imageUploadBodyLimit(c, next)
    if (c.req.path === '/api/v1/admin/templates/bulk-import') return bulkImportBodyLimit(c, next)
    return defaultBodyLimit(c, next)
  })
}

app.route('/api/v1', healthRoutes)
app.route('/api/v1/auth', authRoutes)
app.route('/api/v1', accountsRoutes)
app.route('/api/v1', publicTemplatesRoutes)
app.route('/api/v1', adminTemplatesRoutes)
app.route('/api/v1', templateMediaRoutes)
app.route('/api/v1', publicCategoriesRoutes)
app.route('/api/v1', adminCategoriesRoutes)
app.route('/api/v1', publicOrdersRoutes)
app.route('/api/v1', adminOrdersRoutes)
app.route('/', docsRoutes)

app.onError((error, c) => {
  if (error instanceof ApiError) return failure(c, { code: error.code, message: error.message, details: error.details }, error.status)
  if (error instanceof HTTPException) return failure(c, { code: 'HTTP_ERROR', message: error.message }, error.status)
  console.error(JSON.stringify({ requestId: c.get('requestId'), error: error instanceof Error ? error.name : 'UnknownError' }))
  return failure(c, { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' }, 500)
})

app.notFound((c) => failure(c, { code: 'NOT_FOUND', message: 'The requested API route was not found.' }, 404))
