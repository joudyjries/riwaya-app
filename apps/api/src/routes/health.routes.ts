import { Hono } from 'hono'

import { API_PREFIX, SERVICE_NAME, SERVICE_VERSION } from '@/config/constants'
import { checkReadiness } from '@/services/readiness.service'
import type { ApiEnv } from '@/types/env'
import { failure, success } from '@/utils/response'

export const healthRoutes = new Hono<ApiEnv>()

healthRoutes.get('/health', (c) => success(c, { status: 'ok', service: SERVICE_NAME, environment: c.get('runtimeConfig').environment }))

healthRoutes.get('/version', (c) => success(c, { service: SERVICE_NAME, version: SERVICE_VERSION, apiVersion: c.get('runtimeConfig').apiVersion, basePath: API_PREFIX }))

healthRoutes.get('/ready', async (c) => {
  const report = await checkReadiness(c.env)
  if (!report.ready) return failure(c, { code: 'SERVICE_NOT_READY', message: 'One or more local services are not ready.', details: report }, 503)
  return success(c, report)
})
