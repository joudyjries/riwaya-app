import { SITE_CURRENCY, sumMoney } from '@/config/currency'
import { adminDashboard } from '@/features/admin/data'
import { getAdminTemplatesSnapshot, useAdminStore } from '@/stores/admin.store'
import type { AdminDashboard, AdminInvitationRecord, AdminOrder, AdminPaginated, AdminQuery, AdminTemplateFormValues, Customer, GuestRecord, MediaLibraryAsset } from '@/types/admin'
import type { InvitationTemplate } from '@/types/template'

const wait = <T>(value: T) => Promise.resolve(value)

function paginate<T>(items: T[], query: AdminQuery = {}): AdminPaginated<T> {
  const pageSize = query.pageSize ?? 10
  const page = Math.max(1, query.page ?? 1)
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(page, totalPages)
  return { items: items.slice((safePage - 1) * pageSize, safePage * pageSize), total: items.length, page: safePage, pageSize, totalPages }
}

function includesSearch(value: string, search?: string) {
  return !search || value.toLowerCase().includes(search.trim().toLowerCase())
}

export async function getAdminDashboard(range: '7d' | '30d' | '90d' = '30d'): Promise<AdminDashboard> {
  const state = useAdminStore.getState()
  const revenue = sumMoney(state.payments.filter((payment) => payment.status === 'paid' || payment.status === 'partial').map((payment) => payment.amount))
  const due = sumMoney(state.orders.map((order) => order.dueAmount))
  const revenueSeries = range === '7d' ? adminDashboard.revenueSeries.slice(-7) : adminDashboard.revenueSeries
  return wait({ ...adminDashboard, dataMode: 'mock', revenueSeries, stats: { ...adminDashboard.stats, customers: state.customers.length, activeOrders: state.orders.filter((order) => !['completed', 'cancelled'].includes(order.status)).length, activeInvitations: state.invitations.filter((item) => item.publicationStatus === 'published' || item.publicationStatus === 'scheduled').length, pendingApproval: state.orders.filter((order) => order.status === 'awaiting_approval' || order.status === 'pending_review').length, revenue, due }, recentOrders: state.orders.slice(0, 5), recentActivity: state.activities.slice(0, 5) })
}

export async function getAdminTemplates(query: AdminQuery = {}) {
  const templates = getAdminTemplatesSnapshot().filter((template) => includesSearch(`${template.name.ar} ${template.name.en} ${template.slug}`, query.search)).filter((template) => !query.status || template.status === query.status)
  return wait(paginate(templates, query))
}

export async function getAdminOrders(query: AdminQuery = {}) {
  const orders = useAdminStore.getState().orders.filter((order) => includesSearch(`${order.id} ${order.customerName} ${order.templateName.ar} ${order.templateName.en}`, query.search)).filter((order) => !query.status || order.status === query.status)
  return wait(paginate(orders, query))
}

export async function getAdminCustomers(query: AdminQuery = {}) {
  const customers = useAdminStore.getState().customers.filter((customer) => includesSearch(`${customer.name.ar} ${customer.name.en} ${customer.email} ${customer.phone}`, query.search)).filter((customer) => !query.status || customer.accountStatus === query.status)
  return wait(paginate(customers, query))
}

export async function getAdminInvitations(query: AdminQuery = {}) {
  const invitations = useAdminStore.getState().invitations.filter((invitation) => includesSearch(`${invitation.slug} ${invitation.customerName} ${invitation.templateName.ar} ${invitation.templateName.en}`, query.search)).filter((invitation) => !query.status || invitation.publicationStatus === query.status)
  return wait(paginate(invitations, query))
}

export async function getAdminGuests(query: AdminQuery & { invitationId?: string } = {}) {
  const guests = useAdminStore.getState().guests.filter((guest) => includesSearch(`${guest.name} ${guest.email} ${guest.invitationSlug}`, query.search)).filter((guest) => !query.status || guest.response === query.status).filter((guest) => !query.invitationId || guest.invitationId === query.invitationId)
  return wait(paginate(guests, query))
}

export async function getAdminMedia(query: AdminQuery = {}) {
  const media = useAdminStore.getState().media.filter((asset) => includesSearch(`${asset.name} ${asset.folder} ${asset.kind}`, query.search)).filter((asset) => !query.status || asset.kind === query.status)
  return wait(paginate(media, query))
}

export async function getAdminPayments(query: AdminQuery = {}) {
  const payments = useAdminStore.getState().payments.filter((payment) => includesSearch(`${payment.id} ${payment.orderId} ${payment.customerName}`, query.search)).filter((payment) => !query.status || payment.status === query.status)
  return wait(paginate(payments, query))
}

export function toInvitationTemplate(values: AdminTemplateFormValues, existing?: InvitationTemplate): InvitationTemplate {
  const timestamp = new Date().toISOString().slice(0, 10)
  return {
    id: values.id ?? `template-admin-${Date.now()}`,
    slug: values.slug,
    name: { ar: values.nameAr, en: values.nameEn },
    description: { ar: values.descriptionAr, en: values.descriptionEn },
    categoryIds: values.categoryIds as InvitationTemplate['categoryIds'],
    styles: values.styles,
    colors: values.colors,
    coverImage: values.coverImage || existing?.coverImage || '/templates/noor-01.svg',
    gallery: values.gallery.length > 0 ? values.gallery : [values.coverImage || existing?.coverImage || '/templates/noor-01.svg'],
    demoUrl: values.demoUrl || undefined,
    status: values.status,
    price: values.price ? Number(values.price) : undefined,
    currency: SITE_CURRENCY,
    deliveryTime: values.deliveryValue ? { value: Number(values.deliveryValue), unit: values.deliveryUnit } : undefined,
    features: values.features,
    supportedLanguages: values.supportedLanguages,
    isFeatured: values.isFeatured,
    isPublished: values.isPublished,
    allowEmbed: Boolean(values.demoUrl),
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  }
}

export function exportRowsToCsv(rows: Array<Record<string, unknown>>, filename: string) {
  if (typeof window === 'undefined' || rows.length === 0) return false
  const headers = Object.keys(rows[0])
  const escape = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const csv = [headers.join(','), ...rows.map((row) => headers.map((header) => escape(row[header])).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
  return true
}

export function getAdminSnapshot() {
  return useAdminStore.getState()
}

export type AdminEntity = AdminOrder | AdminInvitationRecord | Customer | GuestRecord | MediaLibraryAsset
