import { Hono } from 'hono'
import { getCookie } from 'hono/cookie'
import { ApiError } from '../../errors/api-error'
import { authenticationMiddleware, requireAuthentication } from '../../middleware/auth'
import { requireRecentAuthentication } from '../../middleware/authorization'
import type { ApiEnv } from '../../types/env'
import { success } from '../../utils/response'
import { authConfig, assertPasswordRuntime } from './config'
import { createPasswordProvider } from './password'
import { authDatabase, byIdentifier, byUserId, publicUser } from './repository'
import { addSeconds, nowIso, randomToken, tokenHash } from './tokens'
import { clearSessionCookie, prepareSession, revokeSessions, sessionCookie } from './session'
import { changePasswordSchema, loginSchema, normalizeIdentifier, readJson, reauthSchema, recoverySchema, tokenPasswordSchema } from './schemas'
import { rateLimit, requestRateLimit } from './rate-limit'
import { protectAuthRequests } from './request-protection'
import { z } from 'zod'

export const authRoutes = new Hono<ApiEnv>()
authRoutes.use('*', authenticationMiddleware, protectAuthRequests)
const invalidLogin = () => new ApiError('LOGIN_INVALID', 'The sign-in details are incorrect or the account is unavailable.', 401)
const dummyHash = `pbkdf2-sha256$v1$600000$${'a3'.repeat(16)}$${'4b'.repeat(32)}`

authRoutes.get('/me', requireAuthentication, (c) => { const auth = c.get('auth')!; return success(c, { user: auth.user, csrfToken: auth.csrfToken }) })
authRoutes.post('/login', async (c) => {
  assertPasswordRuntime(c.env)
  await requestRateLimit(c, 'login')
  const input = await readJson(c.req.raw, loginSchema)
  let identifier: string
  try { identifier = normalizeIdentifier(input.identifier) } catch { identifier = input.identifier.toLowerCase().trim() }
  await rateLimit(c, 'login', identifier)
  const db = authDatabase(c.env), user = await byIdentifier(db, identifier), provider = createPasswordProvider(authConfig(c.env).iterations)
  const valid = await provider.verify(input.password, user?.password_hash ?? dummyHash)
  if (!user || !valid || user.status !== 'active') throw invalidLogin()
  if (provider.needsUpgrade(user.password_hash!)) {
    const upgraded = await provider.hash(input.password)
    await db.prepare('UPDATE users SET password_hash=? WHERE id=? AND password_hash=?').bind(upgraded, user.id, user.password_hash).run()
  }
  const prepared = await prepareSession(c.env, user, input.remember), now = nowIso()
  const oldRaw = getCookie(c, authConfig(c.env).cookieName)
  const statements = [prepared.statement, db.prepare('UPDATE users SET last_login_at=?,updated_at=? WHERE id=? AND EXISTS(SELECT 1 FROM sessions WHERE id=?)').bind(now, now, user.id, prepared.id)]
  if (oldRaw) statements.push(db.prepare('UPDATE sessions SET revoked_at=? WHERE token_hash=?').bind(now, await tokenHash(oldRaw)))
  const result = await db.batch(statements)
  if (result[0].meta?.changes !== 1) throw invalidLogin()
  sessionCookie(c, prepared.raw, prepared.seconds)
  return success(c, { user: publicUser((await byUserId(db, user.id))!), csrfToken: prepared.csrfToken })
})
authRoutes.post('/logout', requireAuthentication, async (c) => { await authDatabase(c.env).prepare('UPDATE sessions SET revoked_at=? WHERE id=?').bind(nowIso(), c.get('auth')!.sessionId).run(); clearSessionCookie(c); return success(c, { loggedOut: true }) })
authRoutes.post('/logout-all', requireAuthentication, async (c) => { const db = authDatabase(c.env), auth = c.get('auth')!, at = nowIso(); await db.batch([db.prepare('UPDATE users SET auth_version=auth_version+1,updated_at=? WHERE id=?').bind(at, auth.subjectId), revokeSessions(db, auth.subjectId, at)]); clearSessionCookie(c); return success(c, { loggedOut: true }) })
authRoutes.get('/sessions', requireAuthentication, async (c) => {
  const auth = c.get('auth')!, config = authConfig(c.env), at = nowIso()
  const rows = await authDatabase(c.env).prepare(`SELECT id,created_at AS createdAt,last_used_at AS lastUsedAt,expires_at AS expiresAt FROM sessions WHERE user_id=? AND revoked_at IS NULL AND expires_at>? AND auth_version=?${auth.user.role === 'admin' ? ' AND last_used_at>?' : ''} ORDER BY created_at DESC`).bind(auth.subjectId, at, auth.authVersion, ...(auth.user.role === 'admin' ? [addSeconds(at, -config.adminIdleMinutes * 60)] : [])).all<{ id: string; createdAt: string; lastUsedAt: string; expiresAt: string }>()
  return success(c, { sessions: rows.results.map((row) => ({ ...row, current: row.id === auth.sessionId })) })
})
authRoutes.delete('/sessions/:id', requireAuthentication, async (c) => {
  const auth = c.get('auth')!, id = c.req.param('id')
  const result = await authDatabase(c.env).prepare('UPDATE sessions SET revoked_at=? WHERE id=? AND user_id=? AND revoked_at IS NULL').bind(nowIso(), id, auth.subjectId).run()
  if (!result.meta?.changes) throw new ApiError('NOT_FOUND', 'Session not found.', 404)
  if (id === auth.sessionId) clearSessionCookie(c)
  return success(c, { revoked: true, current: id === auth.sessionId })
})
authRoutes.post('/reauthenticate', requireAuthentication, async (c) => {
  assertPasswordRuntime(c.env)
  const auth = c.get('auth')!, db = authDatabase(c.env), input = await readJson(c.req.raw, reauthSchema)
  await rateLimit(c, 'reauthenticate', auth.subjectId)
  const user = (await byUserId(db, auth.subjectId))!
  if (!await createPasswordProvider(authConfig(c.env).iterations).verify(input.password, user.password_hash ?? dummyHash)) throw invalidLogin()
  const prepared = await prepareSession(c.env, user, false, user.auth_version, undefined, auth.sessionId)
  const result = await db.batch([prepared.statement, db.prepare('UPDATE sessions SET revoked_at=? WHERE id=? AND EXISTS(SELECT 1 FROM sessions WHERE id=?)').bind(nowIso(), auth.sessionId, prepared.id)])
  if (result[0].meta?.changes !== 1) throw invalidLogin()
  sessionCookie(c, prepared.raw, prepared.seconds)
  return success(c, { user: publicUser(user), csrfToken: prepared.csrfToken })
})
authRoutes.post('/change-password', requireAuthentication, requireRecentAuthentication, async (c) => {
  assertPasswordRuntime(c.env)
  const auth = c.get('auth')!, db = authDatabase(c.env), input = await readJson(c.req.raw, changePasswordSchema), provider = createPasswordProvider(authConfig(c.env).iterations)
  await rateLimit(c, 'change-password', auth.subjectId)
  const user = (await byUserId(db, auth.subjectId))!
  if (!await provider.verify(input.currentPassword, user.password_hash ?? dummyHash)) throw invalidLogin()
  const encoded = await provider.hash(input.password), now = nowIso(), prepared = await prepareSession(c.env, user, false, user.auth_version + 1, encoded)
  const result = await db.batch([
    db.prepare("UPDATE users SET password_hash=?,auth_version=auth_version+1,updated_at=? WHERE id=? AND auth_version=? AND status='active'").bind(encoded, now, user.id, user.auth_version),
    db.prepare('UPDATE sessions SET revoked_at=? WHERE user_id=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND password_hash=?)').bind(now, user.id, user.id, encoded),
    db.prepare('UPDATE account_tokens SET revoked_at=? WHERE user_id=? AND consumed_at IS NULL AND EXISTS(SELECT 1 FROM users WHERE id=? AND password_hash=?)').bind(now, user.id, user.id, encoded),
    prepared.statement,
  ])
  if (!result[0].meta?.changes) throw new ApiError('ACCOUNT_CHANGED', 'The account changed. Please sign in again.', 409)
  sessionCookie(c, prepared.raw, prepared.seconds)
  return success(c, { user: publicUser((await byUserId(db, user.id))!), csrfToken: prepared.csrfToken })
})
authRoutes.post('/forgot-password', async (c) => {
  await requestRateLimit(c, 'recovery')
  const input = await readJson(c.req.raw, recoverySchema)
  let identifier = input.identifier.toLowerCase().trim()
  try { identifier = normalizeIdentifier(input.identifier) } catch { /* same public response for unknown or malformed identifiers */ }
  await rateLimit(c, 'recovery', identifier, 5)
  const db = authDatabase(c.env), user = await byIdentifier(db, identifier), now = nowIso()
  await db.prepare("INSERT INTO recovery_requests(id,user_id,identifier,status,created_at) VALUES(?,?,?,'pending',?)").bind(crypto.randomUUID(), user?.id ?? null, identifier, now).run()
  return success(c, { requested: true, delivery: 'administrator_assisted' }, 202)
})
type TokenRow = { id: string; user_id: string; kind: string; expires_at: string; consumed_at: string | null; revoked_at: string | null; status: string; auth_version: number }
async function validateAccountToken(db: ReturnType<typeof authDatabase>, raw: string, kind: 'activation' | 'reset') {
  const token = await db.prepare('SELECT t.*,u.status,u.auth_version FROM account_tokens t JOIN users u ON u.id=t.user_id WHERE t.token_hash=? AND t.kind=?').bind(await tokenHash(raw), kind).first<TokenRow>()
  if (!token || token.revoked_at) throw new ApiError('TOKEN_INVALID', 'This link is invalid or has been replaced.', 400)
  if (token.consumed_at) throw new ApiError('TOKEN_USED', 'This link has already been used.', 409)
  if (token.expires_at <= nowIso()) throw new ApiError('TOKEN_EXPIRED', 'This link has expired. Contact support for a new one.', 410)
  if (token.status !== (kind === 'activation' ? 'pending_activation' : 'active')) throw new ApiError('ACCOUNT_UNAVAILABLE', 'This account cannot use this link.', 403)
  return token
}
authRoutes.post('/token-status', async (c) => {
  await requestRateLimit(c, 'token-status')
  const input = await readJson(c.req.raw, z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), kind: z.enum(['activation', 'reset']) }).strict())
  await validateAccountToken(authDatabase(c.env), input.token, input.kind)
  return success(c, { valid: true })
})
for (const kind of ['activation', 'reset'] as const) authRoutes.post(kind === 'activation' ? '/activate' : '/reset-password', async (c) => {
  assertPasswordRuntime(c.env)
  await requestRateLimit(c, kind)
  const input = await readJson(c.req.raw, tokenPasswordSchema), db = authDatabase(c.env), token = await validateAccountToken(db, input.token, kind)
  const encoded = await createPasswordProvider(authConfig(c.env).iterations).hash(input.password), now = nowIso(), nonce = randomToken()
  const result = await db.batch([
    db.prepare(`UPDATE account_tokens SET consumed_at=?,consume_nonce=? WHERE id=? AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at>? AND EXISTS(SELECT 1 FROM users WHERE id=? AND status=? AND auth_version=?)`).bind(now, nonce, token.id, now, token.user_id, kind === 'activation' ? 'pending_activation' : 'active', token.auth_version),
    db.prepare("UPDATE users SET password_hash=?,status='active',auth_version=auth_version+1,updated_at=? WHERE id=? AND EXISTS(SELECT 1 FROM account_tokens WHERE id=? AND consume_nonce=?)").bind(encoded, now, token.user_id, token.id, nonce),
    db.prepare('UPDATE sessions SET revoked_at=? WHERE user_id=? AND EXISTS(SELECT 1 FROM account_tokens WHERE id=? AND consume_nonce=?)').bind(now, token.user_id, token.id, nonce),
    db.prepare('UPDATE account_tokens SET revoked_at=? WHERE user_id=? AND id!=? AND consumed_at IS NULL AND EXISTS(SELECT 1 FROM account_tokens WHERE id=? AND consume_nonce=?)').bind(now, token.user_id, token.id, token.id, nonce),
  ])
  if (result[0].meta?.changes !== 1) throw new ApiError('TOKEN_USED', 'This link has already been used or replaced.', 409)
  clearSessionCookie(c)
  return success(c, { completed: true, next: '/login' })
})
