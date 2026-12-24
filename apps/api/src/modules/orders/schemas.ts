import { z } from 'zod'
import type {
  AdminOrderPatchInput,
  AdminOrderSortOption,
  OrderPaymentStatus,
  OrderWorkflowStatus,
  PublicOrderCreateInput,
} from '../../../../packages/shared/src/orders'
import { ApiError } from '../../errors/api-error'

export const MAX_ORDER_JSON_BYTES = 64 * 1024

const orderStatusSchema = z.enum([
  'draft',
  'pending_review',
  'awaiting_payment',
  'in_progress',
  'awaiting_approval',
  'completed',
  'cancelled',
])

const paymentStatusSchema = z.enum(['unpaid', 'partial', 'paid', 'refunded', 'failed'])
const orderSortSchema = z.enum(['newest', 'oldest', 'total_desc', 'total_asc', 'event_date'])
const currencyPattern = /^[A-Z]{3,8}$/

const localizedTextSchema = z.object({
  ar: z.string().trim().max(240),
  en: z.string().trim().max(240),
}).strict()

const timelineItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  time: z.string().trim().max(40),
  title: z.string().trim().max(160),
  description: z.string().trim().max(500),
}).strict()

const eventDetailsSchema = z.object({
  hostNames: z.string().trim().min(2).max(200),
  hostName: z.string().trim().max(160).optional(),
  groomName: z.string().trim().max(120).optional(),
  brideName: z.string().trim().max(120).optional(),
  title: z.string().trim().min(2).max(200),
  date: z.string().trim().min(1).max(40),
  time: z.string().trim().min(1).max(40),
  venue: z.string().trim().min(2).max(240),
  address: z.string().trim().max(400).default(''),
  mapUrl: z.string().trim().max(500).default(''),
  invitationText: z.string().trim().min(10).max(2000),
  guestNotes: z.string().trim().max(1000).default(''),
  timeline: z.array(timelineItemSchema).max(30).default([]),
}).strict()

const themeSchema = z.object({
  colorId: z.string().trim().min(1).max(80),
  fontId: z.string().trim().min(1).max(80),
  language: z.enum(['ar', 'en']),
  openingEffect: z.enum(['page', 'fade', 'none']),
  customTexts: z.object({
    openingLabel: z.string().trim().max(200).default(''),
    rsvpLabel: z.string().trim().max(200).default(''),
    footerNote: z.string().trim().max(500).default(''),
  }).strict(),
}).strict()

const sectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  labelKey: z.string().trim().min(1).max(120),
  visible: z.boolean(),
  order: z.number().int().min(0).max(100),
}).strict()

const mediaItemSchema = z.object({
  id: z.string().trim().min(1).max(100),
  kind: z.enum(['image', 'audio']),
  name: z.string().trim().min(1).max(240),
  mimeType: z.string().trim().min(1).max(120),
  size: z.number().finite().min(0).max(100_000_000),
  url: z.string().trim().max(500).default(''),
  storageKey: z.string().trim().max(240).optional(),
}).strict()

const pricingLineItemSchema = z.object({
  id: z.string().trim().min(1).max(100),
  label: localizedTextSchema,
  amount: z.number().finite().min(0).max(1_000_000_000),
}).strict()

const pricingSchema = z.object({
  currency: z.string().trim().toUpperCase().regex(currencyPattern).default('SYP'),
  items: z.array(pricingLineItemSchema).max(40).default([]),
  subtotal: z.number().finite().min(0).max(1_000_000_000),
  total: z.number().finite().min(0).max(1_000_000_000),
}).strict()

const contactSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(7).max(40),
}).strict()

export const publicOrderCreateSchema = z.object({
  draftId: z.string().trim().min(1).max(100).optional(),
  templateId: z.string().trim().min(1).max(100),
  templateNameAr: z.string().trim().min(1).max(160),
  templateNameEn: z.string().trim().min(1).max(160),
  occasionId: z.string().trim().min(1).max(64),
  packageId: z.string().trim().min(1).max(80),
  packageNameAr: z.string().trim().min(1).max(160),
  packageNameEn: z.string().trim().min(1).max(160),
  contact: contactSchema,
  eventDetails: eventDetailsSchema,
  theme: themeSchema,
  sections: z.array(sectionSchema).max(30).default([]),
  features: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  media: z.array(mediaItemSchema).max(30).default([]),
  pricing: pricingSchema,
  orderNotes: z.string().trim().max(2000).default(''),
}).strict()

export const adminOrderPatchSchema = z.object({
  status: orderStatusSchema.optional(),
  paymentStatus: paymentStatusSchema.optional(),
  dueAmount: z.number().finite().min(0).max(1_000_000_000).optional(),
  deliveryDate: z.union([z.string().trim().max(40), z.null()]).optional(),
  adminNotes: z.string().trim().max(3000).optional(),
  statusNote: z.string().trim().max(500).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, { message: 'At least one field must be updated.' })

function sanitizeExternalUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^(data:|blob:|javascript:)/i.test(trimmed)) return ''
  if (trimmed.startsWith('/')) return trimmed.startsWith('//') ? '' : trimmed
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href
  } catch {
    return ''
  }
  return ''
}

export function normalizePublicOrderInput(raw: z.output<typeof publicOrderCreateSchema>): PublicOrderCreateInput {
  const rawMapUrl = raw.eventDetails.mapUrl.trim()
  if (rawMapUrl) {
    const safeMap = sanitizeExternalUrl(rawMapUrl)
    if (!safeMap || safeMap.startsWith('/')) {
      throw new ApiError('VALIDATION_ERROR', 'Map URL must be a valid HTTP(S) URL.', 422)
    }
  }

  return {
    draftId: raw.draftId,
    templateId: raw.templateId,
    templateNameAr: raw.templateNameAr,
    templateNameEn: raw.templateNameEn,
    occasionId: raw.occasionId,
    packageId: raw.packageId,
    packageNameAr: raw.packageNameAr,
    packageNameEn: raw.packageNameEn,
    contact: {
      fullName: raw.contact.fullName,
      email: raw.contact.email.toLowerCase(),
      phone: raw.contact.phone,
    },
    eventDetails: {
      ...raw.eventDetails,
      mapUrl: rawMapUrl ? sanitizeExternalUrl(rawMapUrl) : '',
    },
    theme: raw.theme,
    sections: raw.sections,
    features: [...new Set(raw.features)],
    media: raw.media.map((item) => ({
      ...item,
      url: sanitizeExternalUrl(item.url),
    })),
    pricing: {
      currency: raw.pricing.currency,
      items: raw.pricing.items,
      subtotal: Math.round(raw.pricing.subtotal * 100) / 100,
      total: Math.round(raw.pricing.total * 100) / 100,
    },
    orderNotes: raw.orderNotes,
  }
}

export interface AdminOrderListFilters {
  search: string
  status?: OrderWorkflowStatus
  paymentStatus?: OrderPaymentStatus
  occasion: string
  sort: AdminOrderSortOption
  page: number
  pageSize: number
}

export function parseAdminOrderListQuery(query: Record<string, string | undefined>): AdminOrderListFilters {
  const rawStatus = query.status?.trim()
  const statusResult = rawStatus ? orderStatusSchema.safeParse(rawStatus) : null
  if (statusResult && !statusResult.success) throw new ApiError('VALIDATION_ERROR', 'Invalid order status filter.', 422)

  const rawPaymentStatus = query.paymentStatus?.trim()
  const paymentResult = rawPaymentStatus ? paymentStatusSchema.safeParse(rawPaymentStatus) : null
  if (paymentResult && !paymentResult.success) throw new ApiError('VALIDATION_ERROR', 'Invalid payment status filter.', 422)

  const rawSort = query.sort?.trim() || 'newest'
  const sortResult = orderSortSchema.safeParse(rawSort)
  if (!sortResult.success) throw new ApiError('VALIDATION_ERROR', 'Invalid sort parameter.', 422)

  const rawPage = query.page ? Number(query.page) : 1
  const rawPageSize = query.pageSize ? Number(query.pageSize) : 25
  if (!Number.isInteger(rawPage) || rawPage < 1 || rawPage > 10_000) throw new ApiError('VALIDATION_ERROR', 'Invalid page parameter.', 422)
  if (!Number.isInteger(rawPageSize) || rawPageSize < 1 || rawPageSize > 100) throw new ApiError('VALIDATION_ERROR', 'Invalid pageSize parameter.', 422)

  return {
    search: (query.search ?? '').trim().slice(0, 120),
    status: statusResult?.data,
    paymentStatus: paymentResult?.data,
    occasion: (query.occasion ?? '').trim().slice(0, 64),
    sort: sortResult.data,
    page: rawPage,
    pageSize: rawPageSize,
  }
}

export async function readOrderJson<S extends z.ZodTypeAny>(request: Request, schema: S, maxBytes = MAX_ORDER_JSON_BYTES): Promise<z.output<S>> {
  const contentType = request.headers.get('content-type') ?? ''
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new ApiError('CONTENT_TYPE_REQUIRED', 'Content-Type must be application/json.', 415)
  }
  let value: unknown
  try {
    const text = await request.text()
    if (new TextEncoder().encode(text).length > maxBytes) throw new ApiError('BODY_TOO_LARGE', 'The request body is too large.', 413)
    value = JSON.parse(text)
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('VALIDATION_ERROR', 'A valid JSON request is required.', 422)
  }
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new ApiError(
      'VALIDATION_ERROR',
      'Please check the order fields.',
      422,
      result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    )
  }
  return result.data
}

export function normalizeAdminOrderPatch(raw: z.output<typeof adminOrderPatchSchema>): AdminOrderPatchInput {
  return {
    status: raw.status,
    paymentStatus: raw.paymentStatus,
    dueAmount: raw.dueAmount === undefined ? undefined : Math.round(raw.dueAmount * 100) / 100,
    deliveryDate: raw.deliveryDate === undefined ? undefined : raw.deliveryDate === null || raw.deliveryDate === '' ? null : raw.deliveryDate,
    adminNotes: raw.adminNotes,
    statusNote: raw.statusNote,
  }
}
