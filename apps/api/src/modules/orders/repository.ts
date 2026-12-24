import type {
  AdminOrderPatchInput,
  AdminOrderRecord,
  AdminOrdersListResult,
  AdminOrdersSummary,
  OrderEventDetailsPayload,
  OrderMediaPayload,
  OrderPaymentStatus,
  OrderPricingPayload,
  OrderSectionPayload,
  OrderStatusHistoryEntry,
  OrderThemePayload,
  OrderWorkflowStatus,
  PublicOrderCreateInput,
  PublicOrderCreateResult,
} from '../../../../packages/shared/src/orders'
import { ApiError } from '../../errors/api-error'
import { normalizeIdentifier } from '../auth/schemas'
import { nowIso } from '../auth/tokens'
import type { D1DatabaseBinding, EnvBindings } from '../../types/env'
import type { AdminOrderListFilters } from './schemas'

interface OrderRow {
  id: string
  order_number: string
  customer_id: string | null
  draft_id: string | null
  template_id: string
  template_name_ar: string
  template_name_en: string
  occasion_id: string
  package_id: string
  package_name_ar: string
  package_name_en: string
  status: OrderWorkflowStatus
  payment_status: OrderPaymentStatus
  currency: string
  subtotal: number
  total: number
  due_amount: number
  contact_name: string
  contact_email: string
  contact_phone: string
  event_title: string
  host_names: string
  event_date: string
  event_time: string
  venue: string
  address: string
  map_url: string
  invitation_text: string
  guest_notes: string
  order_notes: string
  admin_notes: string
  delivery_date: string | null
  event_details_json: string
  theme_json: string
  sections_json: string
  features_json: string
  media_json: string
  pricing_json: string
  status_history_json: string
  created_at: string
  updated_at: string
}

interface OrderSummaryRow {
  total: number
  pending_review: number | null
  awaiting_payment: number | null
  in_progress: number | null
  completed: number | null
  cancelled: number | null
}

export function ordersDatabase(env: EnvBindings): D1DatabaseBinding {
  if (!env.DB) throw new ApiError('DATABASE_UNAVAILABLE', 'Local database binding is not configured.', 503)
  return env.DB
}

function parseJsonField<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function toAdminOrderRecord(row: OrderRow): AdminOrderRecord {
  const fallbackEventDetails: OrderEventDetailsPayload = {
    hostNames: row.host_names,
    title: row.event_title,
    date: row.event_date,
    time: row.event_time,
    venue: row.venue,
    address: row.address,
    mapUrl: row.map_url,
    invitationText: row.invitation_text,
    guestNotes: row.guest_notes,
    timeline: [],
  }
  const fallbackTheme: OrderThemePayload = {
    colorId: '',
    fontId: 'naskh',
    language: 'ar',
    openingEffect: 'page',
    customTexts: { openingLabel: '', rsvpLabel: '', footerNote: '' },
  }
  const fallbackPricing: OrderPricingPayload = {
    currency: row.currency,
    items: [],
    subtotal: Number(row.subtotal ?? 0),
    total: Number(row.total ?? 0),
  }

  return {
    id: row.id,
    orderNumber: row.order_number,
    customerId: row.customer_id ?? null,
    draftId: row.draft_id,
    templateId: row.template_id,
    templateNameAr: row.template_name_ar,
    templateNameEn: row.template_name_en,
    occasionId: row.occasion_id,
    packageId: row.package_id,
    packageNameAr: row.package_name_ar,
    packageNameEn: row.package_name_en,
    status: row.status,
    paymentStatus: row.payment_status,
    currency: row.currency,
    subtotal: Number(row.subtotal ?? 0),
    total: Number(row.total ?? 0),
    dueAmount: Number(row.due_amount ?? 0),
    contact: {
      fullName: row.contact_name,
      email: row.contact_email,
      phone: row.contact_phone,
    },
    eventDetails: parseJsonField<OrderEventDetailsPayload>(row.event_details_json, fallbackEventDetails),
    theme: parseJsonField<OrderThemePayload>(row.theme_json, fallbackTheme),
    sections: parseJsonField<OrderSectionPayload[]>(row.sections_json, []),
    features: parseJsonField<string[]>(row.features_json, []),
    media: parseJsonField<OrderMediaPayload[]>(row.media_json, []),
    pricing: parseJsonField<OrderPricingPayload>(row.pricing_json, fallbackPricing),
    orderNotes: row.order_notes,
    adminNotes: row.admin_notes,
    deliveryDate: row.delivery_date,
    statusHistory: parseJsonField<OrderStatusHistoryEntry[]>(row.status_history_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function escapeLike(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')
}

function orderByClause(sort: AdminOrderListFilters['sort']): string {
  switch (sort) {
    case 'oldest':
      return 'created_at ASC'
    case 'total_desc':
      return 'total DESC, created_at DESC'
    case 'total_asc':
      return 'total ASC, created_at DESC'
    case 'event_date':
      return 'event_date ASC, created_at DESC'
    case 'newest':
    default:
      return 'created_at DESC'
  }
}

function generateOrderNumber(now: string): string {
  const datePart = now.slice(0, 10).replaceAll('-', '')
  const randomPart = crypto.randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()
  return `RW-${datePart}-${randomPart}`
}

async function getOrdersSummary(db: D1DatabaseBinding): Promise<AdminOrdersSummary> {
  const row = await db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'pending_review' THEN 1 ELSE 0 END) AS pending_review,
        SUM(CASE WHEN status = 'awaiting_payment' THEN 1 ELSE 0 END) AS awaiting_payment,
        SUM(CASE WHEN status IN ('in_progress', 'awaiting_approval') THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
      FROM orders
    `)
    .first<OrderSummaryRow>()

  return {
    total: Number(row?.total ?? 0),
    pendingReview: Number(row?.pending_review ?? 0),
    awaitingPayment: Number(row?.awaiting_payment ?? 0),
    inProgress: Number(row?.in_progress ?? 0),
    completed: Number(row?.completed ?? 0),
    cancelled: Number(row?.cancelled ?? 0),
  }
}

interface ExistingUserLookup {
  id: string
  role: 'admin' | 'customer'
  customer_id: string | null
}

function tryNormalizeIdentifier(raw: string): string | null {
  if (!raw.trim()) return null
  try {
    return normalizeIdentifier(raw)
  } catch {
    return null
  }
}

async function ensureCustomerForOrder(
  db: D1DatabaseBinding,
  params: {
    orderNumber: string
    fullName: string
    email: string
    phone: string
    language: 'ar' | 'en'
    city: string
    templateId: string
    templateNameAr: string
    eventTitle: string
    hostNames: string
    eventDate: string
    now: string
  },
): Promise<string | null> {
  const email = tryNormalizeIdentifier(params.email)
  const phone = tryNormalizeIdentifier(params.phone)
  if (!email && !phone) return null

  const existing = await db
    .prepare(`
      SELECT u.id, u.role, c.id AS customer_id
      FROM users u
      LEFT JOIN customers c ON c.user_id = u.id
      WHERE (? IS NOT NULL AND lower(u.email) = lower(?))
         OR (? IS NOT NULL AND u.phone = ?)
      LIMIT 1
    `)
    .bind(email, email, phone, phone)
    .first<ExistingUserLookup>()

  let customerId: string | null = null

  if (existing) {
    if (existing.role !== 'customer') return null
    if (existing.customer_id) {
      customerId = existing.customer_id
    } else {
      customerId = crypto.randomUUID()
      await db
        .prepare('INSERT INTO customers(id, user_id, internal_notes, created_at, updated_at) VALUES(?, ?, ?, ?, ?)')
        .bind(customerId, existing.id, `طلب دعوة ${params.orderNumber} — ${params.hostNames}`, params.now, params.now)
        .run()
    }
  } else {
    const userId = crypto.randomUUID()
    customerId = crypto.randomUUID()
    const note = `طلب دعوة ${params.orderNumber} — ${params.hostNames} (${params.templateNameAr})`
    await db.batch([
      db
        .prepare("INSERT INTO users(id, display_name, email, phone, role, status, language, city, created_at, updated_at) VALUES(?, ?, ?, ?, 'customer', 'pending_activation', ?, ?, ?, ?)")
        .bind(userId, params.fullName, email, phone, params.language, params.city.slice(0, 140), params.now, params.now),
      db
        .prepare('INSERT INTO customers(id, user_id, internal_notes, created_at, updated_at) VALUES(?, ?, ?, ?, ?)')
        .bind(customerId, userId, note, params.now, params.now),
    ])
  }

  const invitationSlug = params.orderNumber.toLowerCase()
  const existingInvitation = await db
    .prepare('SELECT id FROM invitations WHERE slug = ? LIMIT 1')
    .bind(invitationSlug)
    .first<{ id: string }>()

  if (!existingInvitation && customerId) {
    const templateMatch = await db
      .prepare('SELECT id FROM templates WHERE id = ? LIMIT 1')
      .bind(params.templateId)
      .first<{ id: string }>()
    const invitationTitle = params.hostNames ? `${params.eventTitle} — ${params.hostNames}` : params.eventTitle
    await db
      .prepare('INSERT INTO invitations(id, customer_id, template_id, title, slug, status, event_date, created_at, updated_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(
        crypto.randomUUID(),
        customerId,
        templateMatch?.id ?? null,
        invitationTitle.slice(0, 200),
        invitationSlug,
        'draft',
        params.eventDate || null,
        params.now,
        params.now,
      )
      .run()
  }

  return customerId
}

export async function createPublicOrder(db: D1DatabaseBinding, input: PublicOrderCreateInput): Promise<PublicOrderCreateResult> {
  const now = nowIso()
  const id = `ord-${crypto.randomUUID()}`
  const orderNumber = generateOrderNumber(now)
  const defaultDeliveryDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)
  const customerId = await ensureCustomerForOrder(db, {
    orderNumber,
    fullName: input.contact.fullName,
    email: input.contact.email,
    phone: input.contact.phone,
    language: input.theme.language,
    city: input.eventDetails.address,
    templateId: input.templateId,
    templateNameAr: input.templateNameAr,
    eventTitle: input.eventDetails.title,
    hostNames: input.eventDetails.hostNames,
    eventDate: input.eventDetails.date,
    now,
  })
  const initialHistory: OrderStatusHistoryEntry[] = [
    {
      status: 'pending_review',
      at: now,
      note: 'Order submitted via create invitation wizard.',
    },
  ]

  await db
    .prepare(`
      INSERT INTO orders (
        id, order_number, customer_id, draft_id,
        template_id, template_name_ar, template_name_en,
        occasion_id, package_id, package_name_ar, package_name_en,
        status, payment_status, currency, subtotal, total, due_amount,
        contact_name, contact_email, contact_phone,
        event_title, host_names, event_date, event_time, venue, address, map_url,
        invitation_text, guest_notes, order_notes, admin_notes, delivery_date,
        event_details_json, theme_json, sections_json, features_json, media_json, pricing_json, status_history_json,
        created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?
      )
    `)
    .bind(
      id,
      orderNumber,
      customerId,
      input.draftId ?? null,
      input.templateId,
      input.templateNameAr,
      input.templateNameEn,
      input.occasionId,
      input.packageId,
      input.packageNameAr,
      input.packageNameEn,
      'pending_review',
      'unpaid',
      input.pricing.currency,
      input.pricing.subtotal,
      input.pricing.total,
      input.pricing.total,
      input.contact.fullName,
      input.contact.email,
      input.contact.phone,
      input.eventDetails.title,
      input.eventDetails.hostNames,
      input.eventDetails.date,
      input.eventDetails.time,
      input.eventDetails.venue,
      input.eventDetails.address,
      input.eventDetails.mapUrl,
      input.eventDetails.invitationText,
      input.eventDetails.guestNotes,
      input.orderNotes ?? '',
      '',
      defaultDeliveryDate,
      JSON.stringify(input.eventDetails),
      JSON.stringify(input.theme),
      JSON.stringify(input.sections),
      JSON.stringify(input.features),
      JSON.stringify(input.media),
      JSON.stringify(input.pricing),
      JSON.stringify(initialHistory),
      now,
      now,
    )
    .run()

  return {
    id,
    orderNumber,
    customerId,
    status: 'pending_review',
    total: input.pricing.total,
    currency: input.pricing.currency,
    createdAt: now,
  }
}

export async function listAdminOrders(db: D1DatabaseBinding, filters: AdminOrderListFilters): Promise<AdminOrdersListResult> {
  const conditions: string[] = []
  const bindings: unknown[] = []

  if (filters.search) {
    const pattern = `%${escapeLike(filters.search)}%`
    conditions.push(`(
      order_number LIKE ? ESCAPE '\\'
      OR contact_name LIKE ? ESCAPE '\\'
      OR contact_email LIKE ? ESCAPE '\\'
      OR contact_phone LIKE ? ESCAPE '\\'
      OR event_title LIKE ? ESCAPE '\\'
      OR host_names LIKE ? ESCAPE '\\'
      OR template_name_ar LIKE ? ESCAPE '\\'
      OR template_name_en LIKE ? ESCAPE '\\'
      OR venue LIKE ? ESCAPE '\\'
    )`)
    bindings.push(pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern)
  }
  if (filters.status) {
    conditions.push('status = ?')
    bindings.push(filters.status)
  }
  if (filters.paymentStatus) {
    conditions.push('payment_status = ?')
    bindings.push(filters.paymentStatus)
  }
  if (filters.occasion) {
    conditions.push('occasion_id = ?')
    bindings.push(filters.occasion)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const countRow = await db.prepare(`SELECT COUNT(*) AS count FROM orders ${whereClause}`).bind(...bindings).first<{ count: number }>()
  const total = Number(countRow?.count ?? 0)
  const totalPages = Math.max(1, Math.ceil(total / filters.pageSize))
  const safePage = Math.min(filters.page, totalPages)
  const offset = (safePage - 1) * filters.pageSize

  const [rows, summary] = await Promise.all([
    db
      .prepare(`SELECT * FROM orders ${whereClause} ORDER BY ${orderByClause(filters.sort)} LIMIT ? OFFSET ?`)
      .bind(...bindings, filters.pageSize, offset)
      .all<OrderRow>(),
    getOrdersSummary(db),
  ])

  return {
    items: rows.results.map(toAdminOrderRecord),
    total,
    page: safePage,
    pageSize: filters.pageSize,
    totalPages,
    summary,
  }
}

export async function getAdminOrderById(db: D1DatabaseBinding, id: string): Promise<AdminOrderRecord> {
  const row = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<OrderRow>()
  if (!row) throw new ApiError('NOT_FOUND', 'Order not found.', 404)
  return toAdminOrderRecord(row)
}

export async function updateAdminOrder(db: D1DatabaseBinding, id: string, patch: AdminOrderPatchInput): Promise<AdminOrderRecord> {
  const existing = await getAdminOrderById(db, id)
  const now = nowIso()
  const nextStatus = patch.status ?? existing.status
  const nextPaymentStatus = patch.paymentStatus ?? existing.paymentStatus
  const nextDueAmount =
    patch.dueAmount !== undefined
      ? patch.dueAmount
      : patch.paymentStatus === 'paid'
        ? 0
        : existing.dueAmount
  const nextDeliveryDate = patch.deliveryDate !== undefined ? patch.deliveryDate : existing.deliveryDate
  const nextAdminNotes = patch.adminNotes !== undefined ? patch.adminNotes : existing.adminNotes
  const customerId =
    existing.customerId ??
    (await ensureCustomerForOrder(db, {
      orderNumber: existing.orderNumber,
      fullName: existing.contact.fullName,
      email: existing.contact.email,
      phone: existing.contact.phone,
      language: existing.theme.language,
      city: existing.eventDetails.address,
      templateId: existing.templateId,
      templateNameAr: existing.templateNameAr,
      eventTitle: existing.eventDetails.title,
      hostNames: existing.eventDetails.hostNames,
      eventDate: existing.eventDetails.date,
      now,
    }))

  const nextHistory = [...existing.statusHistory]
  if (patch.status !== undefined && patch.status !== existing.status) {
    nextHistory.push({
      status: nextStatus,
      at: now,
      note: patch.statusNote?.trim() || 'Updated by administrator.',
    })
  }

  await db
    .prepare(`
      UPDATE orders
      SET
        customer_id = ?,
        status = ?,
        payment_status = ?,
        due_amount = ?,
        delivery_date = ?,
        admin_notes = ?,
        status_history_json = ?,
        updated_at = ?
      WHERE id = ?
    `)
    .bind(
      customerId,
      nextStatus,
      nextPaymentStatus,
      nextDueAmount,
      nextDeliveryDate,
      nextAdminNotes,
      JSON.stringify(nextHistory),
      now,
      id,
    )
    .run()

  return getAdminOrderById(db, id)
}

export async function deleteAdminOrder(db: D1DatabaseBinding, id: string): Promise<{ deleted: true; id: string }> {
  await getAdminOrderById(db, id)
  const result = await db.prepare('DELETE FROM orders WHERE id = ?').bind(id).run()
  if (!result.meta?.changes) throw new ApiError('NOT_FOUND', 'Order not found.', 404)
  return { deleted: true, id }
}
