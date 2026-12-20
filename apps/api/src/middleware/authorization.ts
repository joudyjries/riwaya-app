import type { MiddlewareHandler } from 'hono'

import { ApiError } from '@/errors/api-error'
import type { ApiEnv } from '@/types/env'

export function requireRole(role: string): MiddlewareHandler<ApiEnv> {
  return async () => {
    throw new ApiError('AUTHORIZATION_REQUIRED', `Role ${role} will be enforced when authentication is connected.`, 403)
  }
}
