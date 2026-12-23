import { z } from 'zod'
import { SITE_CURRENCY } from '@/config/currency'

import { localizedTextSchema, templateCategoryIdSchema, templateColorSchema, templateStatusSchema, templateStyleSchema, type InvitationTemplate, type LocalizedText } from '@/types/template'
import { invitationFeatureSchema, invitationStatusSchema, packageSchema, type InvitationPackage } from '@/types/invitation'

export const adminDataModeSchema = z.enum(['mock', 'connected'])
export const adminOrderStatusSchema = z.enum(['draft', 'pending_review', 'awaiting_payment', 'in_progress', 'awaiting_approval', 'completed', 'cancelled'])
export const adminPaymentStatusSchema = z.enum(['unpaid', 'partial', 'paid', 'refunded', 'failed'])
export const adminPaymentMethodSchema = z.enum(['manual', 'bank_transfer', 'cash', 'card_gateway'])
export const adminPublicationStatusSchema = z.enum(['draft', 'scheduled', 'published', 'paused', 'archived', 'expired'])
export const adminAccountStatusSchema = z.enum(['active', 'invited', 'suspended'])
export const adminGuestResponseSchema = z.enum(['pending', 'attending', 'declined', 'maybe'])
export const adminCouponTypeSchema = z.enum(['fixed', 'percentage'])
export const adminNotificationChannelSchema = z.enum(['email', 'whatsapp', 'telegram'])

const dateSchema = z.string().min(1)

export const customerSchema = z.object({
  id: z.string().min(1),
  name: localizedTextSchema,
  email: z.string().email(),
  phone: z.string().min(7),
  accountStatus: adminAccountStatusSchema,
  invitationsCount: z.number().int().nonnegative(),
  ordersCount: z.number().int().nonnegative(),
  totalSpend: z.number().nonnegative(),
  currency: z.literal(SITE_CURRENCY),
  lastActivityAt: dateSchema,
  createdAt: dateSchema,
  adminNotes: z.string(),
})

export const adminOrderSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  customerName: z.string().min(1),
  templateId: z.string().min(1),
  templateName: localizedTextSchema,
  invitationId: z.string().min(1),
  status: adminOrderStatusSchema,
  paymentStatus: adminPaymentStatusSchema,
  currency: z.literal(SITE_CURRENCY),
  subtotal: z.number().nonnegative(),
  addOnsTotal: z.number().nonnegative(),
  total: z.number().nonnegative(),
  dueAmount: z.number().nonnegative(),
  deliveryDate: dateSchema,
  createdAt: dateSchema,
  adminNotes: z.string(),
  statusHistory: z.object({ status: adminOrderStatusSchema, at: dateSchema, note: z.string() }).array(),
})

export const adminInvitationSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  customerName: z.string().min(1),
  templateId: z.string().min(1),
  templateName: localizedTextSchema,
  slug: z.string().min(1),
  orderId: z.string().min(1),
  orderStatus: adminOrderStatusSchema,
  invitationStatus: invitationStatusSchema,
  publicationStatus: adminPublicationStatusSchema,
  expiresAt: dateSchema.optional(),
  rsvpCount: z.number().int().nonnegative(),
  viewCount: z.number().int().nonnegative(),
  features: invitationFeatureSchema.array(),
  eventTitle: z.string().optional(),
  eventDate: dateSchema.optional(),
  eventVenue: z.string().optional(),
  createdAt: dateSchema,
  updatedAt: dateSchema,
})

export const guestRecordSchema = z.object({
  id: z.string().min(1),
  invitationId: z.string().min(1),
  invitationSlug: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email().or(z.literal('')),
  phone: z.string(),
  response: adminGuestResponseSchema,
  plusOne: z.boolean(),
  message: z.string(),
  respondedAt: z.string().optional(),
  group: z.string().optional(),
  personalToken: z.string().optional(),
  checkedIn: z.boolean().optional(),
  createdAt: dateSchema,
})

export const adminPaymentSchema = z.object({
  id: z.string().min(1),
  orderId: z.string().min(1),
  customerId: z.string().min(1),
  customerName: z.string().min(1),
  amount: z.number().positive(),
  currency: z.literal(SITE_CURRENCY),
  method: adminPaymentMethodSchema,
  status: adminPaymentStatusSchema,
  receiptUrl: z.string().optional(),
  paidAt: z.string().optional(),
  note: z.string(),
  createdAt: dateSchema,
})

export const adminCouponSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(2),
  type: adminCouponTypeSchema,
  value: z.number().positive(),
  expiresAt: dateSchema,
  usageLimit: z.number().int().positive(),
  usedCount: z.number().int().nonnegative(),
  packageIds: z.string().array(),
  isActive: z.boolean(),
})

export const adminCategorySchema = z.object({
  id: z.string().min(1),
  type: z.enum(['occasion', 'style', 'color', 'subcategory']),
  name: localizedTextSchema,
  slug: z.string().min(1),
  color: z.string().optional(),
  parentId: z.string().optional(),
  order: z.number().int().nonnegative(),
  isVisible: z.boolean(),
  templateCount: z.number().int().nonnegative(),
})

export const adminPackageSchema = packageSchema.extend({
  slug: z.string().min(1),
  currency: z.literal(SITE_CURRENCY),
  includedFeatures: invitationFeatureSchema.array(),
  addOnPrices: z.record(z.string(), z.number().nonnegative()),
  hostingMonths: z.number().int().nonnegative(),
  guestLimit: z.number().int().positive(),
  editLimit: z.number().int().positive(),
  isFeatured: z.boolean(),
  isVisible: z.boolean(),
})

export const mediaLibraryAssetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(['image', 'video', 'audio']),
  mimeType: z.string().min(1),
  url: z.string().min(1),
  size: z.number().nonnegative(),
  alt: localizedTextSchema,
  folder: z.string(),
  createdAt: dateSchema,
})

export const adminActivitySchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  title: localizedTextSchema,
  description: localizedTextSchema,
  createdAt: dateSchema,
})

export const adminDashboardSchema = z.object({
  dataMode: adminDataModeSchema,
  stats: z.object({
    customers: z.number().int().nonnegative(),
    newOrders: z.number().int().nonnegative(),
    activeOrders: z.number().int().nonnegative(),
    activeInvitations: z.number().int().nonnegative(),
    pendingApproval: z.number().int().nonnegative(),
    revenue: z.number().nonnegative(),
    due: z.number().nonnegative(),
    rsvpConfirmed: z.number().int().nonnegative(),
  }),
  revenueSeries: z.object({ date: z.string(), revenue: z.number().nonnegative(), orders: z.number().int().nonnegative() }).array(),
  occasionDistribution: z.object({ categoryId: templateCategoryIdSchema, value: z.number().int().nonnegative() }).array(),
  popularTemplates: z.object({ templateId: z.string(), name: localizedTextSchema, orders: z.number().int().nonnegative() }).array(),
  upcomingEvents: z.object({ id: z.string(), title: z.string(), date: dateSchema, invitationId: z.string() }).array(),
  recentOrders: adminOrderSchema.array(),
  recentActivity: adminActivitySchema.array(),
})

export const adminSettingsSchema = z.object({
  projectName: z.string().min(1),
  projectNameAr: z.string().min(1),
  defaultCurrency: z.literal(SITE_CURRENCY),
  enabledLanguages: z.enum(['ar', 'en']).array().min(1),
  defaultHostingMonths: z.number().int().positive(),
  notificationChannels: adminNotificationChannelSchema.array(),
  telegramConfigured: z.boolean(),
})

export type AdminDataMode = z.infer<typeof adminDataModeSchema>
export type AdminOrderStatus = z.infer<typeof adminOrderStatusSchema>
export type AdminPaymentStatus = z.infer<typeof adminPaymentStatusSchema>
export type AdminPaymentMethod = z.infer<typeof adminPaymentMethodSchema>
export type AdminPublicationStatus = z.infer<typeof adminPublicationStatusSchema>
export type AdminAccountStatus = z.infer<typeof adminAccountStatusSchema>
export type AdminGuestResponse = z.infer<typeof adminGuestResponseSchema>
export type AdminCouponType = z.infer<typeof adminCouponTypeSchema>
export type AdminNotificationChannel = z.infer<typeof adminNotificationChannelSchema>
export type Customer = z.infer<typeof customerSchema>
export type AdminOrder = z.infer<typeof adminOrderSchema>
export type AdminInvitationRecord = z.infer<typeof adminInvitationSchema>
export type GuestRecord = z.infer<typeof guestRecordSchema>
export type AdminPayment = z.infer<typeof adminPaymentSchema>
export type AdminCoupon = z.infer<typeof adminCouponSchema>
export type AdminCategoryRecord = z.infer<typeof adminCategorySchema>
export type AdminPackageRecord = z.infer<typeof adminPackageSchema>
export type MediaLibraryAsset = z.infer<typeof mediaLibraryAssetSchema>
export type AdminActivity = z.infer<typeof adminActivitySchema>
export type AdminDashboard = z.infer<typeof adminDashboardSchema>
export type AdminSettings = z.infer<typeof adminSettingsSchema>

export interface AdminContentSettings {
  tagline: LocalizedText
  contactEmail: string
  whatsapp: string
  instagram: string
  featuredTemplateIds: string[]
  faqNote: LocalizedText
}

export interface AdminNotification {
  id: string
  title: LocalizedText
  read: boolean
  createdAt: string
}

export interface AdminQuery {
  search?: string
  status?: string
  page?: number
  pageSize?: number
}

export interface AdminPaginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface AdminTemplateFormValues {
  id?: string
  nameAr: string
  nameEn: string
  descriptionAr: string
  descriptionEn: string
  slug: string
  status: z.infer<typeof templateStatusSchema>
  price: string
  currency: typeof SITE_CURRENCY
  deliveryValue: string
  deliveryUnit: 'days' | 'weeks'
  isFeatured: boolean
  isPublished: boolean
  categoryIds: string[]
  styles: z.infer<typeof templateStyleSchema>[]
  colors: z.infer<typeof templateColorSchema>[]
  coverImage: string
  gallery: string[]
  demoUrl?: string
  features: string[]
  supportedLanguages: ('ar' | 'en')[]
}

export type ManagedTemplate = InvitationTemplate
export type AdminPackage = InvitationPackage & AdminPackageRecord
