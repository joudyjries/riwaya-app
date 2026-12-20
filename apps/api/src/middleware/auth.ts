import type { MiddlewareHandler } from 'hono'

import { ApiError } from '@/errors/api-error'
import type { ApiEnv } from '@/types/env'

export interface AuthContext {
  subjectId: string
  roles: string[]
}

export const authenticationMiddleware: MiddlewareHandler<ApiEnv> = async (c, next) => {
  // Phase 8.1 deliberately keeps authentication as a replaceable boundary.
  c.set('auth', null)
  await next()
}

export const requireAuthentication: MiddlewareHandler<ApiEnv> = async () => {
  throw new ApiError('AUTHENTICATION_REQUIRED', 'Authentication is not enabled in the local foundation.', 401)
}
