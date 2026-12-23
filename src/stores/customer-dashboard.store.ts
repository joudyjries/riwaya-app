import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { useInvitationDataStore } from './invitation-data.store'
import type { CustomerEvent } from '@/features/customer/dashboard-types'
import type { CustomerProfile, CustomerSupportRequest } from '@/types/customer'

const demoSessionKey = 'riwaya-demo-customer'
function initialCustomer() { try { const id = sessionStorage.getItem(demoSessionKey); return id && useInvitationDataStore.getState().data.customers[id] ? id : 'customer-01' } catch { return 'customer-01' } }
function preferencesStorage() { return { getItem: (key: string) => { try { return localStorage.getItem(key) } catch { return null } }, setItem: (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* domain repository reports persistence limits */ } }, removeItem: (key: string) => { try { localStorage.removeItem(key) } catch { /* optional UI preference */ } } } }
interface CustomerDashboardState {
  demoCustomerId: string
  selectedByCustomer: Record<string, string>
  revision: number
  supportRequests: CustomerSupportRequest[]
  switchCustomer: (id: string) => void
  selectInvitation: (customerId: string, id: string) => void
  updateProfile: (profile: CustomerProfile) => void
  markNotificationRead: (id: string) => void
  updateInvitation: (id: string, patch: Partial<CustomerEvent>) => void
}
export const useCustomerDashboardStore = create<CustomerDashboardState>()(persist((set) => ({
  demoCustomerId: initialCustomer(), selectedByCustomer: {}, revision: 0, supportRequests: Object.values(useInvitationDataStore.getState().data.requests),
  switchCustomer: (id) => { if (!useInvitationDataStore.getState().data.customers[id]) return; try { sessionStorage.setItem(demoSessionKey, id) } catch { /* optional session preference */ } set({ demoCustomerId: id }) },
  selectInvitation: (customerId, id) => { if (useInvitationDataStore.getState().data.invitations[id]?.ownerCustomerId !== customerId) return; set((state) => ({ selectedByCustomer: { ...state.selectedByCustomer, [customerId]: id } })) },
  updateProfile: (profile) => useInvitationDataStore.getState().commit({ customers: { [profile.customerId]: profile } }),
  markNotificationRead: (id) => { const notification = useInvitationDataStore.getState().data.notifications[id]; if (notification) { const now = new Date().toISOString(); useInvitationDataStore.getState().commit({ notifications: { [id]: { ...notification, isRead: true, readAt: now, updatedAt: now } } }) } },
  updateInvitation: (id, patch) => { const invitation = useInvitationDataStore.getState().data.invitations[id]; if (invitation) useInvitationDataStore.getState().commit({ invitations: { [id]: { ...invitation, event: patch.event ?? invitation.event, lifecycleStatus: patch.status ?? invitation.lifecycleStatus, expiresAt: patch.expiresAt ?? invitation.expiresAt, updatedAt: new Date().toISOString() } } }) },
}), { name: 'riwaya-customer-dashboard-selection', storage: createJSONStorage(preferencesStorage), partialize: (state) => ({ selectedByCustomer: state.selectedByCustomer }) }))
const unsubscribe = useInvitationDataStore.subscribe((state) => useCustomerDashboardStore.setState({ revision: state.revision, supportRequests: Object.values(state.data.requests) }))
if (import.meta.hot) import.meta.hot.dispose(unsubscribe)
