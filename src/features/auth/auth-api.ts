import { apiClient } from '@/services/api/client'
import type { AccountInvitation, AuthResult, AuthSession, ManagedCustomer, RecoveryRequest } from '../../../packages/shared/src/auth'

let csrfToken = ''
export const getCsrfToken = () => csrfToken
export const clearAuthMemory = () => { csrfToken = '' }
export const acceptAuth = (result: AuthResult) => { csrfToken = result.csrfToken; return result }
async function get<T>(path: string, signal?: AbortSignal) { return (await apiClient.get<{ data: T }>(path, { withCredentials: true, signal })).data.data }
async function write<T>(path: string, body: unknown = {}, method: 'post' | 'patch' | 'delete' = 'post', publicFlow = false) {
  return (await apiClient.request<{ data: T }>({ url: path, method, data: body, withCredentials: true, headers: { 'X-Riwaya-CSRF': publicFlow ? '1' : csrfToken } })).data.data
}
export const authApi = {
  me: async (signal?: AbortSignal) => acceptAuth(await get<AuthResult>('/auth/me', signal)),
  login: async (input: { identifier: string; password: string; remember: boolean }) => acceptAuth(await write<AuthResult>('/auth/login', input, 'post', true)),
  logout: () => write('/auth/logout'), logoutAll: () => write('/auth/logout-all'),
  reauthenticate: async (password: string) => acceptAuth(await write<AuthResult>('/auth/reauthenticate', { password })),
  activate: (token: string, password: string) => write('/auth/activate', { token, password }, 'post', true),
  tokenStatus: (token: string, kind: 'activation' | 'reset') => write<{ valid: boolean }>('/auth/token-status', { token, kind }, 'post', true),
  forgotPassword: (identifier: string) => write('/auth/forgot-password', { identifier }, 'post', true),
  resetPassword: (token: string, password: string) => write('/auth/reset-password', { token, password }, 'post', true),
  changePassword: async (input: { currentPassword: string; password: string }) => acceptAuth(await write<AuthResult>('/auth/change-password', input)),
  sessions: async () => (await get<{ sessions: AuthSession[] }>('/auth/sessions')).sessions,
  revokeSession: (id: string) => write<{ current: boolean }>(`/auth/sessions/${encodeURIComponent(id)}`, {}, 'delete'),
  invitations: async () => (await get<{ invitations: AccountInvitation[] }>('/customer/invitations')).invitations,
  invitation: async (id: string) => (await get<{ invitation: AccountInvitation }>(`/customer/invitations/${encodeURIComponent(id)}`)).invitation,
  customers: async () => (await get<{ customers: Omit<ManagedCustomer, 'invitations'>[] }>('/admin/customers')).customers,
  customer: async (id: string) => (await get<{ customer: ManagedCustomer }>(`/admin/customers/${encodeURIComponent(id)}`)).customer,
  createCustomer: (input: CustomerAccountInput) => write<{ customer: ManagedCustomer; link: string; expiresAt: string }>('/admin/customers', input),
  updateCustomer: (id: string, input: CustomerAccountInput) => write<{ customer: ManagedCustomer; activationRequired: boolean }>(`/admin/customers/${encodeURIComponent(id)}`, input, 'patch'),
  customerAction: (id: string, action: string, input: unknown = {}) => write<{ link?: string; expiresAt?: string }>(`/admin/customers/${encodeURIComponent(id)}/${action}`, input),
  recoveryRequests: async () => (await get<{ requests: RecoveryRequest[] }>('/admin/recovery-requests')).requests,
}
export interface CustomerAccountInput { displayName: string; email: string; phone: string; language: 'ar' | 'en'; city: string; internalNotes: string }
