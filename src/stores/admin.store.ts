import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CURRENCY_STORAGE_VERSION } from '@/config/currency'
import { migrateAdminCurrencyState } from '@/lib/currency-migration'

import { adminActivities, adminCategories, adminContent, adminContentSettings, adminCoupons, adminCustomers, adminGuests, adminInvitations, adminMedia, adminNotifications, adminOrders, adminPackages, adminPayments, adminSettings } from '@/features/admin/data'
import { templateCatalog } from '@/features/templates/data'
import type { MarketingContent } from '@/types/marketing'
import type { InvitationTemplate } from '@/types/template'
import type { AdminActivity, AdminCategoryRecord, AdminContentSettings, AdminCoupon, AdminInvitationRecord, AdminNotification, AdminOrder, AdminPackageRecord, AdminPayment, AdminSettings, Customer, GuestRecord, MediaLibraryAsset } from '@/types/admin'

interface AdminState {
  currencyVersion: typeof CURRENCY_STORAGE_VERSION
  templates: InvitationTemplate[]
  customers: Customer[]
  orders: AdminOrder[]
  invitations: AdminInvitationRecord[]
  guests: GuestRecord[]
  payments: AdminPayment[]
  coupons: AdminCoupon[]
  categories: AdminCategoryRecord[]
  packages: AdminPackageRecord[]
  media: MediaLibraryAsset[]
  activities: AdminActivity[]
  notifications: AdminNotification[]
  content: MarketingContent
  contentSettings: AdminContentSettings
  settings: AdminSettings
  upsertTemplate: (template: InvitationTemplate) => void
  removeTemplate: (id: string) => void
  archiveTemplate: (id: string) => void
  duplicateTemplate: (id: string) => void
  toggleTemplateFeatured: (id: string) => void
  upsertCustomer: (customer: Customer) => void
  addOrder: (order: AdminOrder) => void
  addGuest: (guest: GuestRecord) => void
  updateGuest: (id: string, patch: Partial<GuestRecord>) => void
  removeGuest: (id: string) => void
  upsertCategory: (category: AdminCategoryRecord) => void
  removeCategory: (id: string) => void
  upsertPackage: (item: AdminPackageRecord) => void
  removePackage: (id: string) => void
  upsertCoupon: (item: AdminCoupon) => void
  removeCoupon: (id: string) => void
  updateOrder: (id: string, patch: Partial<AdminOrder>) => void
  updateInvitation: (id: string, patch: Partial<AdminInvitationRecord>) => void
  addPayment: (payment: AdminPayment) => void
  removeMedia: (id: string) => void
  addMedia: (asset: MediaLibraryAsset) => void
  updateContent: (content: MarketingContent) => void
  updateContentSettings: (settings: AdminContentSettings) => void
  updateSettings: (settings: AdminSettings) => void
  markNotificationRead: (id: string) => void
  addActivity: (activity: AdminActivity) => void
}

const now = () => new Date().toISOString().slice(0, 10)

export const useAdminStore = create<AdminState>()(persist((set) => ({
  currencyVersion: CURRENCY_STORAGE_VERSION,
  templates: templateCatalog,
  customers: adminCustomers,
  orders: adminOrders,
  invitations: adminInvitations,
  guests: adminGuests,
  payments: adminPayments,
  coupons: adminCoupons,
  categories: adminCategories,
  packages: adminPackages,
  media: adminMedia,
  activities: adminActivities,
  notifications: adminNotifications,
  content: adminContent,
  contentSettings: adminContentSettings,
  settings: adminSettings,
  upsertTemplate: (template) => set((state) => ({ templates: state.templates.some((item) => item.id === template.id) ? state.templates.map((item) => item.id === template.id ? template : item) : [template, ...state.templates] })),
  removeTemplate: (id) => set((state) => ({ templates: state.templates.filter((item) => item.id !== id) })),
  archiveTemplate: (id) => set((state) => ({ templates: state.templates.map((item) => item.id === id ? { ...item, status: 'draft', isPublished: false, updatedAt: now() } : item) })),
  duplicateTemplate: (id) => set((state) => {
    const source = state.templates.find((item) => item.id === id)
    if (!source) return state
    const copy: InvitationTemplate = { ...source, id: `${source.id}-copy-${Date.now()}`, slug: `${source.slug}-copy`, name: { ar: `${source.name.ar} — نسخة`, en: `${source.name.en} — Copy` }, status: 'draft', isPublished: false, isFeatured: false, createdAt: now(), updatedAt: now() }
    return { templates: [copy, ...state.templates] }
  }),
  toggleTemplateFeatured: (id) => set((state) => ({ templates: state.templates.map((item) => item.id === id ? { ...item, isFeatured: !item.isFeatured, updatedAt: now() } : item) })),
  upsertCustomer: (customer) => set((state) => ({ customers: state.customers.some((item) => item.id === customer.id) ? state.customers.map((item) => item.id === customer.id ? customer : item) : [customer, ...state.customers] })),
  addOrder: (order) => set((state) => ({ orders: [order, ...state.orders] })),
  addGuest: (guest) => set((state) => ({ guests: [guest, ...state.guests] })),
  updateGuest: (id, patch) => set((state) => ({ guests: state.guests.map((item) => item.id === id ? { ...item, ...patch } : item) })),
  removeGuest: (id) => set((state) => ({ guests: state.guests.filter((item) => item.id !== id) })),
  upsertCategory: (category) => set((state) => ({ categories: state.categories.some((item) => item.id === category.id) ? state.categories.map((item) => item.id === category.id ? category : item) : [category, ...state.categories] })),
  removeCategory: (id) => set((state) => ({ categories: state.categories.filter((item) => item.id !== id) })),
  upsertPackage: (item) => set((state) => ({ packages: state.packages.some((entry) => entry.id === item.id) ? state.packages.map((entry) => entry.id === item.id ? item : entry) : [item, ...state.packages] })),
  removePackage: (id) => set((state) => ({ packages: state.packages.filter((item) => item.id !== id) })),
  upsertCoupon: (item) => set((state) => ({ coupons: state.coupons.some((entry) => entry.id === item.id) ? state.coupons.map((entry) => entry.id === item.id ? item : entry) : [item, ...state.coupons] })),
  removeCoupon: (id) => set((state) => ({ coupons: state.coupons.filter((item) => item.id !== id) })),
  updateOrder: (id, patch) => set((state) => ({ orders: state.orders.map((item) => item.id === id ? { ...item, ...patch } : item) })),
  updateInvitation: (id, patch) => set((state) => ({ invitations: state.invitations.map((item) => item.id === id ? { ...item, ...patch } : item) })),
  addPayment: (payment) => set((state) => ({ payments: [payment, ...state.payments] })),
  removeMedia: (id) => set((state) => ({ media: state.media.filter((item) => item.id !== id) })),
  addMedia: (asset) => set((state) => ({ media: [asset, ...state.media] })),
  updateContent: (content) => set({ content }),
  updateContentSettings: (contentSettings) => set((state) => ({ contentSettings, content: { ...state.content, tagline: contentSettings.tagline } })),
  updateSettings: (settings) => set({ settings }),
  markNotificationRead: (id) => set((state) => ({ notifications: state.notifications.map((item) => item.id === id ? { ...item, read: true } : item) })),
  addActivity: (activity) => set((state) => ({ activities: [activity, ...state.activities].slice(0, 50) })),
}), {
  name: 'riwaya-admin-mock-data',
  version: 1,
  migrate: (state) => migrateAdminCurrencyState(state) as AdminState,
  partialize: (state) => ({ currencyVersion: state.currencyVersion, templates: state.templates, customers: state.customers, orders: state.orders, invitations: state.invitations, guests: state.guests, payments: state.payments, coupons: state.coupons, categories: state.categories, packages: state.packages, media: state.media, activities: state.activities, notifications: state.notifications, content: state.content, contentSettings: state.contentSettings, settings: state.settings }),
}))

export function getAdminTemplatesSnapshot() {
  return useAdminStore.getState().templates
}

export function getMarketingContentSnapshot() {
  return useAdminStore.getState().content
}
