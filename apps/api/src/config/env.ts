import { z } from 'zod'

import type { EnvBindings, RuntimeConfig } from '@/types/env'

const environmentSchema = z.object({
  API_VERSION: z.string().trim().min(1).default('v1'),
  ENVIRONMENT: z.string().trim().min(1).default('local'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  AUTH_SECRET: z.string().optional(),
  TURNSTILE_SECRET: z.string().optional(),
})

export function getRuntimeConfig(env: EnvBindings = {}): RuntimeConfig {
  const parsed = environmentSchema.parse(env)
  return {
    apiVersion: parsed.API_VERSION,
    environment: parsed.ENVIRONMENT,
    allowedOrigins: parsed.CORS_ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
    authConfigured: Boolean(parsed.AUTH_SECRET),
    turnstileConfigured: Boolean(parsed.TURNSTILE_SECRET && parsed.TURNSTILE_SECRET !== 'disabled-in-phase-08-1'),
  }
}
