import type { EnvBindings } from '../../types/env'
import { ApiError } from '../../errors/api-error'

export function authConfig(env: EnvBindings) {
  const integer = (value: string | undefined, fallback: number, min: number, max: number) => { const result = value === undefined ? fallback : Number(value); if (!Number.isInteger(result) || result < min || result > max) throw new ApiError('AUTH_CONFIG', 'Invalid authentication configuration.', 503); return result }
  const local = ['local', 'test'].includes(env.ENVIRONMENT ?? '')
  const appOrigin = new URL(env.APP_ORIGIN ?? 'http://127.0.0.1:5160').origin
  if (!local && !appOrigin.startsWith('https://')) throw new ApiError('AUTH_CONFIG', 'HTTPS application origin is required.', 503)
  return { local, appOrigin, cookieName: local ? 'riwaya_session_local' : '__Host-riwaya_session',
    sessionDays: integer(env.AUTH_SESSION_DAYS, 7, 1, 7), rememberDays: integer(env.AUTH_REMEMBER_DAYS, 30, 1, 30), adminHours: integer(env.AUTH_ADMIN_HOURS, 12, 1, 24), adminIdleMinutes: integer(env.AUTH_ADMIN_IDLE_MINUTES, 30, 5, 120), recentMinutes: integer(env.AUTH_RECENT_MINUTES, 15, 1, 30), activationHours: integer(env.AUTH_ACTIVATION_HOURS, 24, 1, 72), resetMinutes: integer(env.AUTH_RESET_MINUTES, 30, 5, 60), rateLimit: integer(env.AUTH_RATE_LIMIT, 10, 1, 100), rateWindow: integer(env.AUTH_RATE_WINDOW_SECONDS, 900, 60, 3600), iterations: integer(env.PASSWORD_ITERATIONS, 600000, 600000, 10000000) }
}
export function assertPasswordRuntime(env: EnvBindings) {
  if (!authConfig(env).local && env.AUTH_WORKER_PASSWORD_PRODUCTION_APPROVED !== 'true') throw new ApiError('PASSWORD_PROVIDER_UNAVAILABLE', 'Password authentication requires an approved production provider and runtime budget.', 503)
}
