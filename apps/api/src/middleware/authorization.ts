import type { MiddlewareHandler } from 'hono'

import { ApiError } from '@/errors/api-error'
import type { ApiEnv } from '@/types/env'
import { authConfig } from '@/modules/auth/config'

export function requireRole(role: string): MiddlewareHandler<ApiEnv> {
  return async (c, next) => {
    const auth = c.get('auth')
    if (!auth) throw new ApiError('AUTHENTICATION_REQUIRED', 'Please sign in.', 401)
    if (!auth.roles.includes(role)) throw new ApiError('FORBIDDEN', 'You do not have access to this resource.', 403)
    await next()
  }
}
export const requireRecentAuthentication: MiddlewareHandler<ApiEnv> = async (c, next) => {
  const auth = c.get('auth')
  if (!auth || Date.parse(auth.authenticatedAt) < Date.now() - authConfig(c.env).recentMinutes * 60000) throw new ApiError('RECENT_AUTH_REQUIRED', 'Confirm your password to continue.', 403)
  await next()
}
