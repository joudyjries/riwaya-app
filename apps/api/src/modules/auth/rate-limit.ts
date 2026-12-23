import type { AppContext } from '../../types/api'
import { ApiError } from '../../errors/api-error'
import { authConfig } from './config'
import { authDatabase } from './repository'
import { tokenHash } from './tokens'

export async function rateLimit(c: AppContext, scope: string, identifier: string, max?: number) {
  const config = authConfig(c.env), db = authDatabase(c.env), now = Math.floor(Date.now() / 1000), limit = max ?? config.rateLimit
  const key = await tokenHash(`${scope}:${identifier}`)
  const row = await db.prepare(`INSERT INTO auth_rate_limits(bucket_key,window_start,attempts) VALUES(?,?,1) ON CONFLICT(bucket_key) DO UPDATE SET attempts=CASE WHEN window_start<=? THEN 1 ELSE attempts+1 END,window_start=CASE WHEN window_start<=? THEN excluded.window_start ELSE window_start END RETURNING attempts,window_start`).bind(key, now, now - config.rateWindow, now - config.rateWindow).first<{ attempts: number; window_start: number }>()
  if (row && row.attempts > limit) { c.header('Retry-After', String(Math.max(1, row.window_start + config.rateWindow - now))); throw new ApiError('RATE_LIMITED', 'Please wait before trying again.', 429) }
}
export async function requestRateLimit(c: AppContext, scope: string) {
  // Only Cloudflare's own runtime request metadata permits trusting its overwritten header.
  const trustedCf = !authConfig(c.env).local && Boolean((c.req.raw as Request & { cf?: unknown }).cf)
  const source = trustedCf ? c.req.header('CF-Connecting-IP') ?? 'unknown' : 'local-network'
  await rateLimit(c, `${scope}:network`, source, authConfig(c.env).rateLimit * 10)
}
