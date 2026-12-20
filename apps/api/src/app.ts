import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'

import { ApiError } from '@/errors/api-error'
import { corsMiddleware } from '@/middleware/cors'
import { requestContext } from '@/middleware/request-context'
import { securityHeaders } from '@/middleware/security'
import { healthRoutes } from '@/routes/health.routes'
import type { ApiEnv } from '@/types/env'
import { failure } from '@/utils/response'

export const app = new Hono<ApiEnv>()

app.use('*', requestContext)
app.use('*', corsMiddleware)
app.use('*', securityHeaders)

app.route('/api/v1', healthRoutes)

app.onError((error, c) => {
  if (error instanceof ApiError) return failure(c, { code: error.code, message: error.message, details: error.details }, error.status)
  if (error instanceof HTTPException) return failure(c, { code: 'HTTP_ERROR', message: error.message }, error.status)
  console.error(JSON.stringify({ requestId: c.get('requestId'), error: error instanceof Error ? error.message : error }))
  return failure(c, { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' }, 500)
})

app.notFound((c) => failure(c, { code: 'NOT_FOUND', message: 'The requested API route was not found.' }, 404))
