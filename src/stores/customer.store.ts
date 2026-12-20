import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { customerGuestbook, customerId, customerNotifications, customerSupportRequests, initialCustomerProfile } from '@/features/customer/data'
import { useAdminStore } from '@/stores/admin.store'
import type { CustomerGuestbookMessage, CustomerNotification, CustomerProfile, CustomerSupportRequest } from '@/types/customer'

interface CustomerState {
  customerId: string
  profile: CustomerProfile
  guestbook: CustomerGuestbookMessage[]
  notifications: CustomerNotification[]
  supportRequests: CustomerSupportRequest[]
  updateProfile: (profile: CustomerProfile) => void
  addGuestbookMessage: (message: CustomerGuestbookMessage) => void
  updateGuestbookMessage: (id: string, patch: Partial<CustomerGuestbookMessage>) => void
  removeGuestbookMessage: (id: string) => void
  addSupportRequest: (request: CustomerSupportRequest) => void
  markNotificationRead: (id: string) => void
}

export const useCustomerStore = create<CustomerState>()(persist((set) => ({
  customerId,
  profile: initialCustomerProfile,
  guestbook: customerGuestbook,
  notifications: customerNotifications,
  supportRequests: customerSupportRequests,
  updateProfile: (profile) => {
    set({ profile })
    const customer = useAdminStore.getState().customers.find((item) => item.id === profile.customerId)
    if (customer) useAdminStore.getState().upsertCustomer({ ...customer, name: profile.name, email: profile.email, phone: profile.phone })
  },
  addGuestbookMessage: (message) => set((state) => ({ guestbook: [message, ...state.guestbook] })),
  updateGuestbookMessage: (id, patch) => set((state) => ({ guestbook: state.guestbook.map((item) => item.id === id ? { ...item, ...patch } : item) })),
  removeGuestbookMessage: (id) => set((state) => ({ guestbook: state.guestbook.filter((item) => item.id !== id) })),
  addSupportRequest: (request) => set((state) => ({ supportRequests: [request, ...state.supportRequests] })),
  markNotificationRead: (id) => set((state) => ({ notifications: state.notifications.map((item) => item.id === id ? { ...item, isRead: true } : item) })),
}), {
  name: 'riwaya-customer-workspace',
  partialize: (state) => ({ customerId: state.customerId, profile: state.profile, guestbook: state.guestbook, notifications: state.notifications, supportRequests: state.supportRequests }),
}))
