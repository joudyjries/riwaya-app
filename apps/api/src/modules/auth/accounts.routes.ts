import { Hono } from 'hono'
import { ApiError } from '../../errors/api-error'
import { authenticationMiddleware, requireAuthentication } from '../../middleware/auth'
import { requireRecentAuthentication, requireRole } from '../../middleware/authorization'
import type { ApiEnv } from '../../types/env'
import { success } from '../../utils/response'
import { authConfig } from './config'
import { accountInvitations, authDatabase, byUserId, managedCustomer, publicUser, userSelect, type UserRow } from './repository'
import { addSeconds, nowIso, randomToken, tokenHash } from './tokens'
import { customerSchema, normalizeIdentifier, readJson, resetLinkSchema, statusSchema } from './schemas'
import { protectAuthRequests } from './request-protection'
import { revokeSessions } from './session'
import type { AppContext } from '../../types/api'

export const accountsRoutes = new Hono<ApiEnv>()
accountsRoutes.use('/admin/*', authenticationMiddleware, requireAuthentication, protectAuthRequests)
accountsRoutes.use('/customer/*', authenticationMiddleware, requireAuthentication, protectAuthRequests)
accountsRoutes.use('/admin/*', requireRole('admin'))
accountsRoutes.use('/customer/*', requireRole('customer'))

async function issueLink(c: AppContext, userId: string, kind: 'activation' | 'reset', extra: ReturnType<ReturnType<typeof authDatabase>['prepare']>[] = []) {
  const db = authDatabase(c.env), config = authConfig(c.env), raw = randomToken(), now = nowIso()
  const expiresAt = addSeconds(now, kind === 'activation' ? config.activationHours * 3600 : config.resetMinutes * 60)
  const result = await db.batch([
    ...extra,
    db.prepare('UPDATE account_tokens SET revoked_at=? WHERE user_id=? AND kind=? AND consumed_at IS NULL AND revoked_at IS NULL').bind(now, userId, kind),
    db.prepare(`INSERT INTO account_tokens(id,user_id,kind,token_hash,created_by,created_at,expires_at) SELECT ?,u.id,?,?,?,?,? FROM users u WHERE u.id=? AND u.status=?`).bind(crypto.randomUUID(), kind, await tokenHash(raw), c.get('auth')!.subjectId, now, expiresAt, userId, kind === 'activation' ? 'pending_activation' : 'active'),
  ])
  if (result.at(-1)?.meta?.changes !== 1) throw new ApiError('ACCOUNT_UNAVAILABLE', 'This account cannot receive that link.', 409)
  const url = new URL(kind === 'activation' ? '/activate-account' : '/reset-password', config.appOrigin)
  url.hash = `token=${raw}`
  return { link: url.href, expiresAt }
}
const duplicateError = (error: unknown) => { if (error instanceof Error && /UNIQUE constraint|unique constraint/i.test(error.message)) throw new ApiError('IDENTIFIER_EXISTS', 'An account already uses this email or phone.', 409); throw error }
function normalizedContacts(input: { email: string; phone: string }) {
  const email = input.email ? normalizeIdentifier(input.email) : null, phone = input.phone ? normalizeIdentifier(input.phone) : null
  if (email && !email.includes('@') || phone && !phone.startsWith('+')) throw new ApiError('IDENTIFIER_INVALID', 'Check the email and phone fields.', 422)
  return { email, phone }
}
accountsRoutes.get('/admin/customers', async (c) => {
  const rows = await authDatabase(c.env).prepare(`${userSelect} WHERE u.role='customer' ORDER BY u.created_at DESC LIMIT 500`).all<UserRow>()
  return success(c, { customers: rows.results.map((row) => ({ user: publicUser(row), internalNotes: row.internal_notes ?? '' })) })
})
accountsRoutes.post('/admin/customers', requireRecentAuthentication, async (c) => {
  const input = await readJson(c.req.raw, customerSchema), db = authDatabase(c.env), { email, phone } = normalizedContacts(input), userId = crypto.randomUUID(), customerId = crypto.randomUUID(), now = nowIso()
  try {
    const link = await issueLink(c, userId, 'activation', [
      db.prepare("INSERT INTO users(id,display_name,email,phone,role,status,language,city,created_at,updated_at) VALUES(?,?,?,?,'customer','pending_activation',?,?,?,?)").bind(userId, input.displayName, email, phone, input.language, input.city, now, now),
      db.prepare('INSERT INTO customers(id,user_id,internal_notes,created_at,updated_at) VALUES(?,?,?,?,?)').bind(customerId, userId, input.internalNotes, now, now),
    ])
    return success(c, { customer: await managedCustomer(db, customerId), ...link }, 201)
  } catch (error) { return duplicateError(error) }
})
accountsRoutes.get('/admin/customers/:id', async (c) => success(c, { customer: await managedCustomer(authDatabase(c.env), c.req.param('id')) }))
accountsRoutes.patch('/admin/customers/:id', requireRecentAuthentication, async (c) => {
  const input = await readJson(c.req.raw, customerSchema), db = authDatabase(c.env), existing = await managedCustomer(db, c.req.param('id')), { email, phone } = normalizedContacts(input), now = nowIso()
  const contactsChanged = existing.user.email !== email || existing.user.phone !== phone
  const extra = contactsChanged ? ",status=CASE WHEN status IN ('suspended','disabled') THEN status ELSE 'pending_activation' END,password_hash=NULL,auth_version=auth_version+1" : ''
  try {
    await db.batch([
      db.prepare(`UPDATE users SET display_name=?,email=?,phone=?,language=?,city=?,updated_at=?${extra} WHERE id=? AND role='customer'`).bind(input.displayName, email, phone, input.language, input.city, now, existing.user.id),
      db.prepare('UPDATE customers SET internal_notes=?,updated_at=? WHERE id=?').bind(input.internalNotes, now, existing.user.customerId),
      ...(contactsChanged ? [revokeSessions(db, existing.user.id, now), db.prepare('UPDATE account_tokens SET revoked_at=? WHERE user_id=? AND consumed_at IS NULL').bind(now, existing.user.id)] : []),
    ])
    return success(c, { customer: await managedCustomer(db, existing.user.customerId!), activationRequired: contactsChanged })
  } catch (error) { return duplicateError(error) }
})
accountsRoutes.post('/admin/customers/:id/activation-link', requireRecentAuthentication, async (c) => {
  const customer = await managedCustomer(authDatabase(c.env), c.req.param('id'))
  if (customer.user.status !== 'pending_activation') throw new ApiError('ACCOUNT_UNAVAILABLE', 'The account is not awaiting activation.', 409)
  return success(c, await issueLink(c, customer.user.id, 'activation'))
})
accountsRoutes.get('/admin/recovery-requests', async (c) => {
  const rows = await authDatabase(c.env).prepare('SELECT id,user_id AS userId,identifier,status,created_at AS createdAt,verified_at AS verifiedAt FROM recovery_requests ORDER BY created_at DESC LIMIT 200').all()
  return success(c, { requests: rows.results })
})
accountsRoutes.post('/admin/customers/:id/reset-link', requireRecentAuthentication, async (c) => {
  const input = await readJson(c.req.raw, resetLinkSchema), db = authDatabase(c.env), customer = await managedCustomer(db, c.req.param('id')), contact = normalizeIdentifier(input.verifiedContact)
  if (customer.user.status !== 'active' || customer.user[input.verifiedChannel] !== contact) throw new ApiError('IDENTITY_VERIFICATION_REQUIRED', 'Verify identity through an existing account contact first.', 422)
  const now = nowIso(), id = input.recoveryRequestId ?? crypto.randomUUID()
  if (input.recoveryRequestId) {
    const request = await db.prepare("SELECT id FROM recovery_requests WHERE id=? AND user_id=? AND status='pending'").bind(id, customer.user.id).first()
    if (!request) throw new ApiError('NOT_FOUND', 'Recovery request not found.', 404)
  }
  const statement = input.recoveryRequestId
    ? db.prepare("UPDATE recovery_requests SET status='issued',verified_by=?,verified_at=?,verification_note=?,verified_channel=? WHERE id=? AND user_id=? AND status='pending'").bind(c.get('auth')!.subjectId, now, input.verificationNote, input.verifiedChannel, id, customer.user.id)
    : db.prepare("INSERT INTO recovery_requests(id,user_id,identifier,status,verified_by,verified_at,verification_note,verified_channel,created_at) VALUES(?,?,?,'issued',?,?,?,?,?)").bind(id, customer.user.id, contact, c.get('auth')!.subjectId, now, input.verificationNote, input.verifiedChannel, now)
  return success(c, await issueLink(c, customer.user.id, 'reset', [statement]))
})
for (const action of ['suspend', 'disable', 'reactivate', 'revoke-sessions'] as const) accountsRoutes.post(`/admin/customers/:id/${action}`, requireRecentAuthentication, async (c) => {
  await readJson(c.req.raw, statusSchema)
  const db = authDatabase(c.env), customer = await managedCustomer(db, c.req.param('id')), user = (await byUserId(db, customer.user.id))!, now = nowIso()
  if (action === 'revoke-sessions') await db.batch([db.prepare('UPDATE users SET auth_version=auth_version+1,updated_at=? WHERE id=?').bind(now, user.id), revokeSessions(db, user.id, now)])
  else {
    if (action === 'reactivate' && !['suspended', 'disabled'].includes(user.status)) throw new ApiError('ACCOUNT_UNAVAILABLE', 'Only suspended or disabled accounts can be reactivated.', 409)
    const status = action === 'suspend' ? 'suspended' : action === 'disable' ? 'disabled' : user.password_hash ? 'active' : 'pending_activation'
    await db.batch([db.prepare("UPDATE users SET status=?,auth_version=auth_version+1,updated_at=? WHERE id=? AND role='customer'").bind(status, now, user.id), revokeSessions(db, user.id, now), db.prepare('UPDATE account_tokens SET revoked_at=? WHERE user_id=? AND consumed_at IS NULL').bind(now, user.id)])
  }
  return success(c, { customer: await managedCustomer(db, customer.user.customerId!) })
})
accountsRoutes.get('/customer/invitations', async (c) => {
  const customerId = c.get('auth')!.user.customerId
  return success(c, { invitations: customerId ? await accountInvitations(authDatabase(c.env), customerId) : [] })
})
accountsRoutes.get('/customer/invitations/:id', async (c) => {
  const customerId = c.get('auth')!.user.customerId
  const invitation = customerId ? (await accountInvitations(authDatabase(c.env), customerId, c.req.param('id')))[0] : undefined
  if (!invitation) throw new ApiError('NOT_FOUND', 'Invitation not found.', 404)
  return success(c, { invitation })
})
