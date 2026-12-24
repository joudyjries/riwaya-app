export type OrderWorkflowStatus =
  | 'draft'
  | 'pending_review'
  | 'awaiting_payment'
  | 'in_progress'
  | 'awaiting_approval'
  | 'completed'
  | 'cancelled'

export type OrderPaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded' | 'failed'

export type AdminOrderSortOption = 'newest' | 'oldest' | 'total_desc' | 'total_asc' | 'event_date'

export interface OrderLocalizedText {
  ar: string
  en: string
}

export interface OrderTimelineEntry {
  id: string
  time: string
  title: string
  description: string
}

export interface OrderEventDetailsPayload {
  hostNames: string
  hostName?: string
  groomName?: string
  brideName?: string
  title: string
  date: string
  time: string
  venue: string
  address: string
  mapUrl: string
  invitationText: string
  guestNotes: string
  timeline: OrderTimelineEntry[]
}

export interface OrderThemePayload {
  colorId: string
  fontId: string
  language: 'ar' | 'en'
  openingEffect: 'page' | 'fade' | 'none'
  customTexts: {
    openingLabel: string
    rsvpLabel: string
    footerNote: string
  }
}

export interface OrderSectionPayload {
  id: string
  labelKey: string
  visible: boolean
  order: number
}

export interface OrderMediaPayload {
  id: string
  kind: 'image' | 'audio'
  name: string
  mimeType: string
  size: number
  url: string
  storageKey?: string
}

export interface OrderPricingLineItem {
  id: string
  label: OrderLocalizedText
  amount: number
}

export interface OrderPricingPayload {
  currency: string
  items: OrderPricingLineItem[]
  subtotal: number
  total: number
}

export interface OrderContactPayload {
  fullName: string
  email: string
  phone: string
}

export interface OrderStatusHistoryEntry {
  status: OrderWorkflowStatus
  at: string
  note: string
}

export interface PublicOrderCreateInput {
  draftId?: string
  templateId: string
  templateNameAr: string
  templateNameEn: string
  occasionId: string
  packageId: string
  packageNameAr: string
  packageNameEn: string
  contact: OrderContactPayload
  eventDetails: OrderEventDetailsPayload
  theme: OrderThemePayload
  sections: OrderSectionPayload[]
  features: string[]
  media: OrderMediaPayload[]
  pricing: OrderPricingPayload
  orderNotes?: string
}

export interface PublicOrderCreateResult {
  id: string
  orderNumber: string
  customerId: string | null
  status: OrderWorkflowStatus
  total: number
  currency: string
  createdAt: string
}

export interface AdminOrderRecord {
  id: string
  orderNumber: string
  customerId: string | null
  draftId: string | null
  templateId: string
  templateNameAr: string
  templateNameEn: string
  occasionId: string
  packageId: string
  packageNameAr: string
  packageNameEn: string
  status: OrderWorkflowStatus
  paymentStatus: OrderPaymentStatus
  currency: string
  subtotal: number
  total: number
  dueAmount: number
  contact: OrderContactPayload
  eventDetails: OrderEventDetailsPayload
  theme: OrderThemePayload
  sections: OrderSectionPayload[]
  features: string[]
  media: OrderMediaPayload[]
  pricing: OrderPricingPayload
  orderNotes: string
  adminNotes: string
  deliveryDate: string | null
  statusHistory: OrderStatusHistoryEntry[]
  createdAt: string
  updatedAt: string
}

export interface AdminOrdersSummary {
  total: number
  pendingReview: number
  awaitingPayment: number
  inProgress: number
  completed: number
  cancelled: number
}

export interface AdminOrdersListResult {
  items: AdminOrderRecord[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  summary: AdminOrdersSummary
}

export interface AdminOrderPatchInput {
  status?: OrderWorkflowStatus
  paymentStatus?: OrderPaymentStatus
  dueAmount?: number
  deliveryDate?: string | null
  adminNotes?: string
  statusNote?: string
}
