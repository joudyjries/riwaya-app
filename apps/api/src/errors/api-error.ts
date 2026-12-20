import type { ContentfulStatusCode } from 'hono/utils/http-status'

export class ApiError extends Error {
  readonly code: string
  readonly status: ContentfulStatusCode
  readonly details?: unknown

  constructor(code: string, message: string, status: ContentfulStatusCode = 400, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
  }
}
