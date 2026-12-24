export interface D1PreparedStatementBinding {
  bind(...values: unknown[]): D1PreparedStatementBinding
  first<T = unknown>(columnName?: string): Promise<T | null>
  all<T = unknown>(): Promise<{ success: boolean; results: T[]; meta?: Record<string, unknown> }>
  run(): Promise<{ success: boolean; meta?: { changes?: number; [key: string]: unknown } }>
}

export interface D1DatabaseBinding {
  prepare(query: string): D1PreparedStatementBinding
  batch(statements: D1PreparedStatementBinding[]): Promise<{ success: boolean; results?: unknown[]; meta?: { changes?: number; [key: string]: unknown } }[]>
}

export interface R2HttpMetadata {
  contentType?: string
  cacheControl?: string
}

export interface R2ObjectBodyBinding {
  key: string
  size: number
  etag?: string
  httpEtag?: string
  httpMetadata?: R2HttpMetadata
  arrayBuffer(): Promise<ArrayBuffer>
}

export interface R2BucketBinding {
  head(key: string): Promise<unknown | null>
  get?(key: string): Promise<R2ObjectBodyBinding | null>
  put?(key: string, value: ArrayBuffer | Uint8Array | ReadableStream | string, options?: { httpMetadata?: R2HttpMetadata }): Promise<unknown>
  delete?(key: string): Promise<void>
}

export interface EnvBindings {
  DB?: D1DatabaseBinding
  MEDIA_BUCKET?: R2BucketBinding
  API_VERSION?: string
  ENVIRONMENT?: string
  CORS_ALLOWED_ORIGINS?: string
  AUTH_SECRET?: string
  TURNSTILE_SECRET?: string
  APP_ORIGIN?: string
  AUTH_SESSION_DAYS?: string
  AUTH_REMEMBER_DAYS?: string
  AUTH_ADMIN_HOURS?: string
  AUTH_ADMIN_IDLE_MINUTES?: string
  AUTH_RECENT_MINUTES?: string
  AUTH_ACTIVATION_HOURS?: string
  AUTH_RESET_MINUTES?: string
  AUTH_RATE_LIMIT?: string
  AUTH_RATE_WINDOW_SECONDS?: string
  PASSWORD_ITERATIONS?: string
  AUTH_WORKER_PASSWORD_PRODUCTION_APPROVED?: string
}

export interface RuntimeConfig {
  apiVersion: string
  environment: string
  allowedOrigins: string[]
  authConfigured: boolean
  turnstileConfigured: boolean
}

export interface ApiEnv {
  Bindings: EnvBindings
  Variables: {
    requestId: string
    runtimeConfig: RuntimeConfig
    auth: AuthState | null
  }
}

export interface AuthState {
  subjectId: string
  roles: string[]
  user: import('../../../../packages/shared/src/auth').AuthUser
  sessionId: string
  authenticatedAt: string
  csrfToken: string
  authVersion: number
}
