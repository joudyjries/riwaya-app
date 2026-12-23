import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { bootstrapLocalAdmin } from '../src/modules/auth/bootstrap'
import { normalizeIdentifier } from '../src/modules/auth/schemas'
import { passwordProvider } from '../src/modules/auth/password'
import type { D1DatabaseBinding } from '../src/types/env'
import type { AuthResult } from '../../../packages/shared/src/auth'

let runtime: Miniflare, db: D1DatabaseBinding & { exec: (sql: string) => Promise<unknown> }
const origin = 'http://127.0.0.1:5173', adminPassword = 'Isolated administrator phrase 2026', customerPassword = 'A private customer passphrase 2026', nextPassword = 'A different private passphrase 2027'
interface Browser { cookie: string; csrf: string }
const admin: Browser = { cookie: '', csrf: '' }, customer: Browser = { cookie: '', csrf: '' }
type Envelope<T> = { success: boolean; data: T; error?: { code: string } }
async function request<T = Record<string, unknown>>(path: string, method = 'GET', body?: unknown, browser?: Browser, extra: Record<string, string> = {}) {
  const publicFlow = ['/auth/login', '/auth/activate', '/auth/reset-password', '/auth/forgot-password', '/auth/token-status'].includes(path)
  const headers: Record<string, string> = { Origin: origin, 'Content-Type': 'application/json', 'X-Riwaya-CSRF': publicFlow ? '1' : browser?.csrf || '1', ...extra }
  if (browser?.cookie) headers.Cookie = browser.cookie
  const response = await runtime.dispatchFetch(`http://localhost/api/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const cookie = response.headers.get('set-cookie')
  if (browser && cookie) browser.cookie = cookie.split(';')[0]
  const json = await response.json() as Envelope<T>
  if (browser && json.success && (json.data as AuthResult).csrfToken) browser.csrf = (json.data as AuthResult).csrfToken
  return { response, json }
}
before(async () => {
  const bundled = await build({ entryPoints: ['apps/api/src/index.ts'], bundle: true, write: false, format: 'esm', platform: 'browser', external: ['node:crypto'], tsconfig: 'apps/api/tsconfig.json' })
  runtime = new Miniflare(convertV4MiniflareOptions({ modules: true, script: bundled.outputFiles[0].text, compatibilityDate: '2025-10-01', compatibilityFlags: ['nodejs_compat'], d1Databases: { DB: 'isolated-auth-tests' }, bindings: { ENVIRONMENT: 'test', APP_ORIGIN: origin, CORS_ALLOWED_ORIGINS: origin, AUTH_RATE_LIMIT: '100' } }))
  db = await runtime.getD1Database('DB') as unknown as typeof db
  const sql = await readFile('database/migrations/0001_local_accounts.sql', 'utf8')
  // D1 exec accepts one complete statement per line. Keep trigger bodies intact.
  const cleaned = sql.replace(/--[^\n]*/g, '')
  const triggers = cleaned.match(/CREATE TRIGGER[\s\S]*?END;/g) ?? []
  const statements = [...cleaned.replace(/CREATE TRIGGER[\s\S]*?END;/g, '').split(';').filter((part) => part.trim()).map((part) => part + ';'), ...triggers]
  for (const statement of statements) await db.exec(statement.replace(/\s+/g, ' ').trim())
  await bootstrapLocalAdmin(db, 'Isolated admin', 'admin@example.test', adminPassword)
})
after(async () => { await runtime?.dispose() })

test('phone normalization and password policy preserve international/Arabic passphrases', async () => {
  for (const value of ['0947754167', '+963947754167', '00963947754167', '٠٩٤٧٧٥٤١٦٧']) assert.equal(normalizeIdentifier(value), '+963947754167')
  assert.equal(normalizeIdentifier('Admin@Example.TEST '), 'admin@example.test')
  const phrase = 'هذه عبارة مرور عربية طويلة وآمنة للاختبار'
  const encoded = await passwordProvider.hash(phrase)
  assert.ok(encoded.startsWith('pbkdf2-sha256$v1$600000$'))
  assert.equal(await passwordProvider.verify(phrase, encoded), true)
  assert.equal(await passwordProvider.verify(phrase + 'x', encoded), false)
  assert.notEqual(await passwordProvider.hash(phrase), encoded)
  await assert.rejects(passwordProvider.hash('123456789012345'))
})
test('administrator login creates opaque HttpOnly session, me persists and bootstrap preserves credentials', async () => {
  const result = await request<AuthResult>('/auth/login', 'POST', { identifier: 'ADMIN@example.test', password: adminPassword, remember: true }, admin)
  assert.equal(result.response.status, 200); assert.equal(result.json.data.user.role, 'admin')
  assert.match(result.response.headers.get('set-cookie')!, /HttpOnly/i)
  assert.match(result.response.headers.get('set-cookie')!, /SameSite=Lax/i)
  assert.equal(result.response.headers.get('cache-control'), 'no-store')
  assert.ok(!JSON.stringify(result.json).includes('password_hash'))
  assert.ok(!JSON.stringify(result.json).includes(admin.cookie.split('=')[1]))
  assert.equal((await request('/auth/me', 'GET', undefined, admin)).response.status, 200)
  await assert.rejects(bootstrapLocalAdmin(db, 'Different admin', 'different@example.test', adminPassword))
})
let customerId: string, userId: string, activation: string
test('admin creates pending real account atomically, rejects duplicate identifiers and public roles', async () => {
  const input = { displayName: 'Test customer', email: 'customer@example.test', phone: '0947754167', language: 'ar', city: 'Damascus', internalNotes: 'Synthetic account only' }
  const created = await request<{ customer: { user: { id: string; customerId: string; status: string } }; link: string }>('/admin/customers', 'POST', input, admin)
  assert.equal(created.response.status, 201); customerId = created.json.data.customer.user.customerId; userId = created.json.data.customer.user.id; activation = new URL(created.json.data.link).hash.slice(7)
  assert.equal(created.json.data.customer.user.status, 'pending_activation')
  assert.equal((await request('/auth/login', 'POST', { identifier: input.email, password: customerPassword })).response.status, 401)
  assert.equal((await request('/admin/customers', 'POST', input, admin)).response.status, 409)
  assert.equal((await request('/admin/customers', 'POST', { ...input, email: 'second@example.test', phone: '00963947754167' }, admin)).response.status, 409)
  assert.equal((await request('/admin/customers', 'POST', { ...input, role: 'admin' }, admin)).response.status, 422)
})
test('activation is single-use even under concurrent submission, stores hashes only', async () => {
  assert.equal((await request('/auth/token-status', 'POST', { token: activation, kind: 'activation' })).response.status, 200)
  const both = await Promise.all([request('/auth/activate', 'POST', { token: activation, password: customerPassword }), request('/auth/activate', 'POST', { token: activation, password: customerPassword })])
  assert.deepEqual(both.map((item) => item.response.status).sort(), [200, 409])
  const row = await db.prepare('SELECT password_hash,status FROM users WHERE id=?').bind(userId).first<{ password_hash: string; status: string }>()
  assert.equal(row!.status, 'active'); assert.ok(!row!.password_hash.includes(customerPassword)); assert.match(row!.password_hash, /600000/)
  assert.equal((await db.prepare('SELECT token_hash FROM account_tokens WHERE user_id=?').bind(userId).first<{ token_hash: string }>())!.token_hash.includes(activation), false)
})
test('email and phone login restore real identity and enforce invitation ownership', async () => {
  assert.equal((await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: customerPassword }, customer)).response.status, 200)
  assert.equal((await request('/auth/login', 'POST', { identifier: '00963947754167', password: customerPassword }, customer)).response.status, 200)
  assert.equal((await request<AuthResult>('/auth/me', 'GET', undefined, customer)).json.data.user.id, userId)
  assert.equal((await request('/admin/customers', 'GET', undefined, customer)).response.status, 403)
  assert.equal((await request('/customer/invitations')).response.status, 401)
  await db.prepare("INSERT INTO invitations(id,customer_id,title,status,created_at,updated_at) VALUES('owned',?,'Own invitation','draft',?,?)").bind(customerId, new Date().toISOString(), new Date().toISOString()).run()
  assert.equal((await request('/customer/invitations/owned', 'GET', undefined, customer)).response.status, 200)
  const second = await request<{ customer: { user: { customerId: string } } }>('/admin/customers', 'POST', { displayName: 'Second isolated customer', email: 'other-owner@example.test' }, admin)
  const otherId = second.json.data.customer.user.customerId
  await db.prepare("INSERT INTO invitations(id,customer_id,title,status,created_at,updated_at) VALUES('foreign-invitation',?,'Private to another customer','draft',?,?)").bind(otherId, new Date().toISOString(), new Date().toISOString()).run()
  assert.equal((await request('/customer/invitations/foreign-invitation', 'GET', undefined, customer)).response.status, 404)
  const ownList = await request<{ invitations: { id: string }[] }>('/customer/invitations?customerId='+otherId, 'GET', undefined, customer)
  assert.deepEqual(ownList.json.data.invitations.map((item) => item.id), ['owned'])
  assert.equal((await request('/customer/invitations/other-customers-invitation', 'GET', undefined, customer)).response.status, 404)
  assert.equal((await request('/admin/customers/'+customerId, 'PATCH', { role: 'admin' }, customer)).response.status, 403)
})
test('CSRF, origin, content type and recent admin authentication are checked on server', async () => {
  assert.equal((await request('/auth/logout', 'POST', {}, customer, { 'X-Riwaya-CSRF': '' })).response.status, 403)
  assert.equal((await request('/auth/login', 'POST', { identifier: 'x', password: 'x' }, undefined, { Origin: 'https://untrusted.test' })).response.status, 403)
  assert.equal((await request('/auth/login', 'POST', {}, undefined, { 'Content-Type': 'text/plain' })).response.status, 415)
  await db.prepare('UPDATE sessions SET authenticated_at=? WHERE token_hash IS NOT NULL AND user_id=(SELECT id FROM users WHERE role=?)').bind('2020-01-01T00:00:00.000Z', 'admin').run()
  assert.equal((await request('/admin/customers/'+customerId+'/activation-link', 'POST', {}, admin)).json.error?.code, 'RECENT_AUTH_REQUIRED')
  assert.equal((await request<AuthResult>('/auth/reauthenticate', 'POST', { password: adminPassword }, admin)).response.status, 200)
})
test('password recovery records real request generically; identity-verified reset revokes sessions and cannot race-reuse', async () => {
  const a = await request('/auth/forgot-password', 'POST', { identifier: 'customer@example.test' }), b = await request('/auth/forgot-password', 'POST', { identifier: 'unknown@example.test' })
  assert.deepEqual(a.json.data, b.json.data); assert.equal(a.response.status, 202)
  assert.equal((await request('/admin/customers/'+customerId+'/reset-link', 'POST', {}, admin)).response.status, 422)
  const reset = await request<{ link: string }>('/admin/customers/'+customerId+'/reset-link', 'POST', { verificationNote: 'Identity verified through the previously registered contact.', verifiedChannel: 'email', verifiedContact: 'customer@example.test' }, admin)
  assert.equal(reset.response.status, 200)
  const token = new URL(reset.json.data.link).hash.slice(7)
  const both = await Promise.all([request('/auth/reset-password', 'POST', { token, password: nextPassword }), request('/auth/reset-password', 'POST', { token, password: nextPassword })])
  assert.deepEqual(both.map((r) => r.response.status).sort(), [200, 409])
  assert.equal((await request('/auth/me', 'GET', undefined, customer)).response.status, 401)
  assert.equal((await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: customerPassword })).response.status, 401)
  assert.equal((await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: nextPassword }, customer)).response.status, 200)
})
test('suspension invalidates existing sessions without deleting data; reactivation restores login', async () => {
  assert.equal((await request('/admin/customers/'+customerId+'/suspend', 'POST', { reason: 'Synthetic suspension test' }, admin)).response.status, 200)
  assert.equal((await request('/auth/me', 'GET', undefined, customer)).response.status, 401)
  assert.equal((await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: nextPassword })).response.status, 401)
  assert.equal((await request('/admin/customers/'+customerId+'/reactivate', 'POST', { reason: 'Synthetic reactivation test' }, admin)).response.status, 200)
  assert.equal((await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: nextPassword }, customer)).response.status, 200)
  assert.ok(await db.prepare("SELECT id FROM invitations WHERE id='owned'").first())
})
test('password change replaces current session, revokes others; logout-all and logout persist revocation', async () => {
  const second: Browser = { cookie: '', csrf: '' }
  await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: nextPassword }, second)
  const changed = await request('/auth/change-password', 'POST', { currentPassword: nextPassword, password: customerPassword }, customer)
  assert.equal(changed.response.status, 200)
  assert.equal((await request('/auth/me', 'GET', undefined, second)).response.status, 401)
  assert.equal((await request('/auth/me', 'GET', undefined, customer)).response.status, 200)
  assert.equal((await request('/auth/logout-all', 'POST', {}, customer)).response.status, 200)
  assert.equal((await request('/auth/me', 'GET', undefined, customer)).response.status, 401)
  await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: customerPassword }, customer)
  const logout = await request('/auth/logout', 'POST', {}, customer)
  assert.equal(logout.response.status, 200); assert.match(logout.response.headers.get('set-cookie')!, /Max-Age=0/i)
})
test('server expiration, expired links, rate limiting and last-admin protection', async () => {
  await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: customerPassword }, customer)
  await db.prepare('UPDATE sessions SET expires_at=? WHERE user_id=?').bind('2020-01-01T00:00:00.000Z', userId).run()
  assert.equal((await request('/auth/me', 'GET', undefined, customer)).response.status, 401)
  await assert.rejects(db.prepare("UPDATE users SET status='disabled' WHERE role='admin'").run())
  await db.prepare("INSERT INTO auth_rate_limits(bucket_key,window_start,attempts) VALUES('not-the-key',0,1)").run()
  const { tokenHash } = await import('../src/modules/auth/tokens')
  await db.prepare('INSERT OR REPLACE INTO auth_rate_limits(bucket_key,window_start,attempts) VALUES(?,?,101)').bind(await tokenHash('login:limited@example.test'), Math.floor(Date.now()/1000)).run()
  assert.equal((await request('/auth/login', 'POST', { identifier: 'limited@example.test', password: 'not-a-real-password' })).response.status, 429)
  const reset = await request<{ link: string }>('/admin/customers/'+customerId+'/reset-link', 'POST', { verificationNote: 'Synthetic identity verification for expiry test', verifiedChannel: 'phone', verifiedContact: '+963947754167' }, admin)
  await db.prepare('UPDATE account_tokens SET expires_at=? WHERE user_id=?').bind('2020-01-01T00:00:00.000Z', userId).run()
  assert.equal((await request('/auth/reset-password', 'POST', { token: new URL(reset.json.data.link).hash.slice(7), password: nextPassword })).response.status, 410)
})

test('production cookies are Secure and host-only, strong hashing cannot silently fall back', async () => {
  const { Hono } = await import('hono'), { sessionCookie } = await import('../src/modules/auth/session'), { authConfig, assertPasswordRuntime } = await import('../src/modules/auth/config')
  const { createPasswordProvider } = await import('../src/modules/auth/password')
  const application = new Hono<import('../src/types/env').ApiEnv>()
  application.get('/', (context) => { sessionCookie(context, 'test-cookie-value', 60); return context.text('ok') })
  const response = await application.request('https://riwaya.example/', {}, { ENVIRONMENT: 'production', APP_ORIGIN: 'https://riwaya.example' })
  const cookie = response.headers.get('set-cookie')!
  assert.match(cookie, /^__Host-riwaya_session=/); assert.match(cookie, /; Secure/); assert.match(cookie, /; HttpOnly/); assert.match(cookie, /; Path=\//); assert.ok(!cookie.includes('Domain='))
  assert.throws(() => assertPasswordRuntime({ ENVIRONMENT: 'production', APP_ORIGIN: 'https://riwaya.example' }), /approved production/)
  assert.throws(() => authConfig({ ENVIRONMENT: 'production', APP_ORIGIN: 'http://riwaya.example' }), /HTTPS/)
  assert.throws(() => createPasswordProvider(100000), /Unsafe/)
})

test('sessions are owner-scoped, expired activation links and disabled accounts remain unavailable', async () => {
  const first: Browser = { cookie: '', csrf: '' }, second: Browser = { cookie: '', csrf: '' }
  await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: customerPassword }, first)
  await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: customerPassword }, second)
  const list = await request<{ sessions: { id: string; current: boolean }[] }>('/auth/sessions', 'GET', undefined, first)
  const other = list.json.data.sessions.find((session) => !session.current)!
  assert.equal(list.json.data.sessions.filter((session) => session.current).length, 1)
  assert.equal((await request('/auth/sessions/'+other.id, 'DELETE', {}, first)).response.status, 200)
  assert.equal((await request('/auth/me', 'GET', undefined, second)).response.status, 401)
  assert.equal((await request('/auth/sessions/not-owned', 'DELETE', {}, first)).response.status, 404)
  const pending = await request<{ customer: { user: { customerId: string; id: string } }; link: string }>('/admin/customers', 'POST', { displayName: 'Expired activation fixture', email: 'expires@example.test' }, admin)
  await db.prepare('UPDATE account_tokens SET expires_at=? WHERE user_id=?').bind('2020-01-01T00:00:00.000Z', pending.json.data.customer.user.id).run()
  assert.equal((await request('/auth/activate', 'POST', { token: new URL(pending.json.data.link).hash.slice(7), password: customerPassword })).response.status, 410)
  assert.equal((await request('/admin/customers/'+customerId+'/disable', 'POST', { reason: 'Synthetic disabled-account test' }, admin)).response.status, 200)
  assert.equal((await request('/auth/me', 'GET', undefined, first)).response.status, 401)
  assert.equal((await request('/auth/login', 'POST', { identifier: 'customer@example.test', password: customerPassword })).response.status, 401)
})
