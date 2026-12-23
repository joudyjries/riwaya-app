export type AccountRole = 'admin' | 'customer'
export type AccountStatus = 'pending_activation' | 'active' | 'suspended' | 'disabled'
export interface AuthUser {
  id: string
  displayName: string
  role: AccountRole
  status: AccountStatus
  email: string | null
  phone: string | null
  language: 'ar' | 'en'
  customerId: string | null
  city: string
  lastLoginAt: string | null
  createdAt: string
}
export interface AuthSession { id: string; createdAt: string; lastUsedAt: string; expiresAt: string; current: boolean }
export interface AuthResult { user: AuthUser; csrfToken: string }
export interface AccountInvitation { id: string; customerId: string; title: string; slug: string | null; status: string; eventDate: string | null; createdAt: string }
export interface ManagedCustomer { user: AuthUser; internalNotes: string; invitations: AccountInvitation[] }
export interface RecoveryRequest { id: string; userId: string | null; identifier: string; status: 'pending' | 'issued' | 'closed'; createdAt: string; verifiedAt: string | null }
