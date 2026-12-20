import { zValidator } from '@hono/zod-validator'
import type { MiddlewareHandler } from 'hono'
import { z } from 'zod'

import { ApiError } from '@/errors/api-error'
import type { ApiEnv } from '@/types/env'

export function validateJson<T extends z.ZodTypeAny>(schema: T): MiddlewareHandler<ApiEnv> {
  return zValidator('json', schema, (result) => {
    if (!result.success) throw new ApiError('VALIDATION_ERROR', 'The request body is invalid.', 422, result.error.flatten())
  })
}
