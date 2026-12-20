export interface D1PreparedStatementBinding {
  first<T = unknown>(columnName?: string): Promise<T | null>
  run(): Promise<{ success: boolean; meta?: Record<string, unknown> }>
}

export interface D1DatabaseBinding {
  prepare(query: string): D1PreparedStatementBinding
}

export interface R2BucketBinding {
  head(key: string): Promise<unknown | null>
}

export interface EnvBindings {
  DB?: D1DatabaseBinding
  MEDIA_BUCKET?: R2BucketBinding
  API_VERSION?: string
  ENVIRONMENT?: string
  CORS_ALLOWED_ORIGINS?: string
  AUTH_SECRET?: string
  TURNSTILE_SECRET?: string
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
}
