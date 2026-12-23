import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { ApiClientError } from '@/services/api/client'
import { create } from 'zustand'
import { authApi, clearAuthMemory } from './auth-api'

export const authKey = ['auth', 'current-user'] as const
export const isSignedOut = (error: unknown) => error instanceof ApiClientError && error.status === 401
export const demoMode = import.meta.env.DEV && import.meta.env.VITE_ENABLE_CUSTOMER_DEMO === 'true'
export const useDemoPreview = create<{ selected: boolean; select: (selected: boolean) => void }>((set) => ({ selected: false, select: (selected) => set({ selected: demoMode && selected }) }))
const eventName = 'riwaya-auth-changed'
const authTabId = crypto.randomUUID()
function broadcastAuthChange() { const nonce = JSON.stringify({ id: crypto.randomUUID(), sender: authTabId }); try { const channel = new BroadcastChannel(eventName); channel.postMessage(nonce); channel.close() } catch { /* focus reconciliation still verifies the cookie */ } try { localStorage.setItem(eventName, nonce) } catch { /* No credentials are stored in browser storage. */ } }
function clearScopedQueries(client: QueryClient) { client.removeQueries({ predicate: (query) => !(query.queryKey.length === 2 && query.queryKey[0] === 'auth' && query.queryKey[1] === 'current-user') }) }
export function forgetUserQueries(client: QueryClient) { void client.cancelQueries({ queryKey: authKey }); clearAuthMemory(); clearScopedQueries(client); client.setQueryData(authKey, null) }
export function useCurrentUser() { return useQuery({ queryKey: authKey, queryFn: ({ signal }) => authApi.me(signal), retry: false, staleTime: 30000, refetchOnWindowFocus: 'always', refetchInterval: 60000 }) }
export function useAuthSynchronization() {
  const client = useQueryClient()
  useEffect(() => {
    let seen = ''
    const changed = (nonce: string) => { if (nonce === seen) return; try { const message = JSON.parse(nonce) as { sender?: string }; if (message.sender === authTabId) return } catch { return } seen = nonce; forgetUserQueries(client); void client.invalidateQueries({ queryKey: authKey }) }
    const storage = (event: StorageEvent) => { if (event.key === eventName && event.newValue) changed(event.newValue) }
    let channel: BroadcastChannel | undefined
    try { channel = new BroadcastChannel(eventName); channel.onmessage = (event: MessageEvent<unknown>) => { if (typeof event.data === 'string') changed(event.data) } } catch { /* storage/focus fallback */ }
    window.addEventListener('storage', storage)
    return () => { channel?.close(); window.removeEventListener('storage', storage) }
  }, [client])
}
export function useLogin() { const client = useQueryClient(); return useMutation({ gcTime: 0, mutationFn: authApi.login, onSuccess: (result) => { useDemoPreview.getState().select(false); void client.cancelQueries({ queryKey: authKey }); clearScopedQueries(client); client.setQueryData(authKey, result); broadcastAuthChange() } }) }
export function useLogout() { const client = useQueryClient(); return useMutation({ gcTime: 0, mutationFn: authApi.logout, onSuccess: () => { forgetUserQueries(client); broadcastAuthChange() } }) }
export function useLogoutAll() { const client = useQueryClient(); return useMutation({ gcTime: 0, mutationFn: authApi.logoutAll, onSuccess: () => { forgetUserQueries(client); broadcastAuthChange() } }) }
export function useActivateAccount() { const client = useQueryClient(); return useMutation({ gcTime: 0, mutationFn: ({ token, password }: { token: string; password: string }) => authApi.activate(token, password), onSuccess: () => { forgetUserQueries(client); broadcastAuthChange() } }) }
export const useForgotPassword = () => useMutation({ gcTime: 0, mutationFn: authApi.forgotPassword })
export function useResetPassword() { const client = useQueryClient(); return useMutation({ gcTime: 0, mutationFn: ({ token, password }: { token: string; password: string }) => authApi.resetPassword(token, password), onSuccess: () => { forgetUserQueries(client); broadcastAuthChange() } }) }
export function useChangePassword() { const client = useQueryClient(); return useMutation({ gcTime: 0, mutationFn: authApi.changePassword, onSuccess: (result) => { void client.cancelQueries({ queryKey: authKey }); clearScopedQueries(client); client.setQueryData(authKey, result); broadcastAuthChange() } }) }
export function useSessions() { const user = useCurrentUser(); return useQuery({ queryKey: ['auth', user.data?.user.id, 'sessions'], queryFn: authApi.sessions, enabled: Boolean(user.data), retry: false }) }
