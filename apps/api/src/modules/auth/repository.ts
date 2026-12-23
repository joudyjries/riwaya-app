import { ApiError } from '../../errors/api-error'
import type { D1DatabaseBinding, EnvBindings } from '../../types/env'
import type { AuthUser, AccountInvitation, ManagedCustomer } from '../../../../../packages/shared/src/auth'

export interface UserRow { id: string; display_name: string; email: string | null; phone: string | null; password_hash: string | null; role: AuthUser['role']; status: AuthUser['status']; language: 'ar' | 'en'; city: string; auth_version: number; last_login_at: string | null; created_at: string; updated_at: string; customer_id: string | null; internal_notes?: string }
export const userSelect = 'SELECT u.*,c.id AS customer_id,c.internal_notes FROM users u LEFT JOIN customers c ON c.user_id=u.id'
export const publicUser = (row: UserRow): AuthUser => ({ id: row.id, displayName: row.display_name, email: row.email, phone: row.phone, role: row.role, status: row.status, language: row.language, city: row.city, customerId: row.customer_id, lastLoginAt: row.last_login_at, createdAt: row.created_at })
export function authDatabase(env: EnvBindings): D1DatabaseBinding { if (!env.DB) throw new ApiError('DATABASE_UNAVAILABLE', 'The account database is unavailable.', 503); return env.DB }
export const byUserId = (db: D1DatabaseBinding, id: string) => db.prepare(`${userSelect} WHERE u.id=?`).bind(id).first<UserRow>()
export const byIdentifier = (db: D1DatabaseBinding, identifier: string) => db.prepare(`${userSelect} WHERE u.email=? COLLATE NOCASE OR u.phone=?`).bind(identifier, identifier).first<UserRow>()
export async function accountInvitations(db: D1DatabaseBinding, customerId: string, id?: string): Promise<AccountInvitation[]> {
  const result = await db.prepare(`SELECT id,customer_id AS customerId,title,slug,status,event_date AS eventDate,created_at AS createdAt FROM invitations WHERE customer_id=?${id ? ' AND id=?' : ''} ORDER BY created_at DESC`).bind(...(id ? [customerId, id] : [customerId])).all<AccountInvitation>()
  return result.results
}
export async function managedCustomer(db: D1DatabaseBinding, id: string): Promise<ManagedCustomer> {
  const user = await db.prepare(`${userSelect} WHERE c.id=? AND u.role='customer'`).bind(id).first<UserRow>()
  if (!user) throw new ApiError('NOT_FOUND', 'Account not found.', 404)
  return { user: publicUser(user), internalNotes: user.internal_notes ?? '', invitations: await accountInvitations(db, id) }
}
