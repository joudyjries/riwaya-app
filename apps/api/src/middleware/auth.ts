import type { MiddlewareHandler } from 'hono'

import { ApiError } from '@/errors/api-error'
import type { ApiEnv } from '@/types/env'
import { resolveSession } from '@/modules/auth/session'

export interface AuthContext {
  subjectId: string
  roles: string[]
}

export const authenticationMiddleware: MiddlewareHandler<ApiEnv> = async (c, next) => {
  c.set('auth', await resolveSession(c))
  await next()
}

export const requireAuthentication: MiddlewareHandler<ApiEnv> = async (c, next) => {
  if (!c.get('auth')) throw new ApiError('AUTHENTICATION_REQUIRED', 'Please sign in to continue.', 401)
  await next()
}
