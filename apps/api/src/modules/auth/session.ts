import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import type { AppContext } from '../../types/api'
import type { AuthState, D1DatabaseBinding, EnvBindings } from '../../types/env'
import { authConfig } from './config'
import { addSeconds, nowIso, randomToken, sessionCsrf, tokenHash } from './tokens'
import { authDatabase, publicUser, type UserRow } from './repository'
import { ApiError } from '../../errors/api-error'

export interface SessionRow extends UserRow { session_id: string; session_auth_version: number; authenticated_at: string; last_used_at: string; expires_at: string }
export function sessionCookie(c: AppContext, token: string, seconds: number) { const config = authConfig(c.env); setCookie(c, config.cookieName, token, { httpOnly: true, secure: !config.local, sameSite: 'Lax', path: '/', maxAge: seconds }) }
export function clearSessionCookie(c: AppContext) { const config = authConfig(c.env); deleteCookie(c, config.cookieName, { path: '/', secure: !config.local, httpOnly: true, sameSite: 'Lax' }) }
export async function resolveSession(c: AppContext): Promise<AuthState | null> {
  const config = authConfig(c.env), raw = getCookie(c, config.cookieName)
  if (config.local && !['localhost', '127.0.0.1', '[::1]'].includes(new URL(c.req.url).hostname)) throw new ApiError('AUTH_CONFIG', 'Local authentication must use a loopback host.', 503)
  if (!raw || !/^[a-f0-9]{64}$/.test(raw)) return null
  const db = authDatabase(c.env), now = nowIso()
  const row = await db.prepare(`SELECT u.*,c.id AS customer_id,s.id AS session_id,s.auth_version AS session_auth_version,s.authenticated_at,s.last_used_at,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN customers c ON c.user_id=u.id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>?`).bind(await tokenHash(raw), now).first<SessionRow>()
  if (!row || row.status !== 'active' || row.auth_version !== row.session_auth_version || row.role === 'admin' && Date.parse(row.last_used_at) < Date.now() - config.adminIdleMinutes * 60000) { clearSessionCookie(c); return null }
  if (Date.parse(row.last_used_at) < Date.now() - 300000) await db.prepare('UPDATE sessions SET last_used_at=? WHERE id=? AND revoked_at IS NULL').bind(now, row.session_id).run()
  return { subjectId: row.id, roles: [row.role], user: publicUser(row), sessionId: row.session_id, authenticatedAt: row.authenticated_at, authVersion: row.auth_version, csrfToken: await sessionCsrf(raw) }
}
export async function prepareSession(env: EnvBindings, user: UserRow, remember: boolean, version = user.auth_version, expectedPasswordHash?: string, parentSessionId?: string) {
  const db = authDatabase(env), config = authConfig(env), at = nowIso(), raw = randomToken(), id = crypto.randomUUID()
  const seconds = user.role === 'admin' ? config.adminHours * 3600 : (remember ? config.rememberDays : config.sessionDays) * 86400
  const statement = db.prepare(`INSERT INTO sessions(id,user_id,token_hash,auth_version,created_at,authenticated_at,last_used_at,expires_at) SELECT ?,u.id,?,?,?,?,?,? FROM users u WHERE u.id=? AND u.status='active' AND u.auth_version=?${expectedPasswordHash ? ' AND u.password_hash=?' : ''}${parentSessionId ? ' AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND user_id=u.id AND revoked_at IS NULL AND expires_at>?)' : ''}`).bind(id, await tokenHash(raw), version, at, at, at, addSeconds(at, seconds), user.id, version, ...(expectedPasswordHash ? [expectedPasswordHash] : []), ...(parentSessionId ? [parentSessionId, at] : []))
  return { statement, raw, id, seconds, csrfToken: await sessionCsrf(raw) }
}
export function revokeSessions(db: D1DatabaseBinding, userId: string, at = nowIso()) { return db.prepare('UPDATE sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL').bind(at, userId) }
