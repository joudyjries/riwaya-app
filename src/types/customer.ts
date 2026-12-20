import { z } from 'zod'

import { localizedTextSchema } from '@/types/template'
import { adminGuestResponseSchema, adminOrderStatusSchema, adminPaymentStatusSchema } from '@/types/admin'

export const customerLanguageSchema = z.enum(['ar', 'en'])
export const customerNotificationPreferenceSchema = z.object({
  orderUpdates: z.boolean(),
  rsvpUpdates: z.boolean(),
  paymentUpdates: z.boolean(),
  hostingReminders: z.boolean(),
})

export const customerProfileSchema = z.object({
  customerId: z.string().min(1),
  name: localizedTextSchema,
  email: z.string().email(),
  phone: z.string().min(7),
  avatarUrl: z.string().optional(),
  language: customerLanguageSchema,
  notifications: customerNotificationPreferenceSchema,
})

export const customerGuestbookMessageSchema = z.object({
  id: z.string().min(1),
  invitationId: z.string().min(1),
  guestName: z.string().min(1),
  message: z.string().min(1),
  isVisible: z.boolean(),
  isFavorite: z.boolean(),
  isArchived: z.boolean(),
  createdAt: z.string().min(1),
})

export const customerSupportRequestSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  invitationId: z.string().optional(),
  orderId: z.string().optional(),
  subject: z.string().min(1),
  message: z.string().min(1),
  status: z.enum(['open', 'in_review', 'resolved']),
  createdAt: z.string().min(1),
})

export const customerNotificationSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  type: z.enum(['order', 'invitation', 'payment', 'rsvp', 'hosting', 'support']),
  title: localizedTextSchema,
  description: localizedTextSchema,
  href: z.string(),
  isRead: z.boolean(),
  createdAt: z.string().min(1),
})

export const customerInvitationEditRequestSchema = z.object({
  id: z.string().min(1),
  invitationId: z.string().min(1),
  customerId: z.string().min(1),
  subject: z.string().min(1),
  message: z.string().min(1),
  status: z.enum(['open', 'in_review', 'resolved']),
  createdAt: z.string().min(1),
})

export interface CustomerRsvpSummary {
  total: number
  attending: number
  declined: number
  pending: number
  maybe: number
  expectedPeople: number
}

export interface CustomerDashboardData {
  invitationsCount: number
  activeInvitations: number
  activeOrders: number
  totalGuests: number
  rsvp: CustomerRsvpSummary
  upcomingInvitationId?: string
  upcomingEventTitle?: string
  upcomingEventDate?: string
  upcomingEventVenue?: string
  recentGuestbook: CustomerGuestbookMessage[]
  outstandingAmount: number
  paidAmount: number
}

export interface CustomerOrderTimelineStep {
  id: string
  status: z.infer<typeof adminOrderStatusSchema>
  at?: string
  note?: string
  completed: boolean
}

export interface CustomerShareStats {
  views: number
  personalLinks: number
  lastSharedAt?: string
}

export type CustomerLanguage = z.infer<typeof customerLanguageSchema>
export type CustomerNotificationPreference = z.infer<typeof customerNotificationPreferenceSchema>
export type CustomerProfile = z.infer<typeof customerProfileSchema>
export type CustomerGuestbookMessage = z.infer<typeof customerGuestbookMessageSchema>
export type CustomerSupportRequest = z.infer<typeof customerSupportRequestSchema>
export type CustomerNotification = z.infer<typeof customerNotificationSchema>
export type CustomerInvitationEditRequest = z.infer<typeof customerInvitationEditRequestSchema>
export type CustomerGuestResponse = z.infer<typeof adminGuestResponseSchema>
export type CustomerPaymentStatus = z.infer<typeof adminPaymentStatusSchema>
