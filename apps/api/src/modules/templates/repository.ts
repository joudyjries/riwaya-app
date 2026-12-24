import type {
  AdminTemplateBulkImportError,
  AdminTemplateBulkImportResult,
  AdminTemplateBulkPublishResult,
  AdminTemplateRecord,
  AdminTemplatesListResult,
  AdminTemplateSummary,
  PublicTemplateCategory,
  PublicTemplateRecord,
  PublicTemplatesListResult,
  TemplateCategoryItem,
  TemplateReadinessStatus,
} from '../../../../packages/shared/src/templates'
import { ApiError } from '../../errors/api-error'
import { nowIso } from '../auth/tokens'
import type { D1DatabaseBinding, EnvBindings } from '../../types/env'
export { seedTemplateIfMissing, type SeedTemplateInput } from './seed-helper'
import {
  assertHasPreviewOrDemo,
  normalizePrice,
  normalizeSafeUrlOrPath,
  normalizeTemplateCreateInput,
  type NormalizedTemplatePayload,
  type PublicTemplateListFilters,
  type TemplateListFilters,
} from './schemas'

interface TemplateRow {
  id: string
  name_ar: string
  name_en: string
  slug: string
  category_id: string
  category_name_ar: string | null
  category_name_en: string | null
  description_ar: string
  description_en: string
  preview_image: string | null
  demo_url: string | null
  price: number | null
  currency: string
  status: TemplateReadinessStatus
  is_published: number
  is_featured: number
  sort_order: number
  linked_invitations_count: number
  created_at: string
  updated_at: string
}

interface CategoryRow {
  id: string
  slug: string
  name_ar: string
  name_en: string
  sort_order: number
}

interface PublicCategoryRow extends CategoryRow {
  count: number
}

interface PublicTemplateRow {
  id: string
  name_ar: string
  name_en: string
  slug: string
  category_id: string
  category_name_ar: string | null
  category_name_en: string | null
  description_ar: string
  description_en: string
  preview_image: string | null
  demo_url: string | null
  price: number | null
  currency: string
  status: TemplateReadinessStatus
  is_featured: number
  sort_order: number
}

interface SummaryRow {
  total: number
  ready: number | null
  coming_soon: number | null
  published: number | null
  hidden: number | null
  featured: number | null
}

const templateSelect = `
  SELECT
    t.id,
    t.name_ar,
    t.name_en,
    t.slug,
    t.category_id,
    c.name_ar AS category_name_ar,
    c.name_en AS category_name_en,
    t.description_ar,
    t.description_en,
    t.preview_image,
    t.demo_url,
    t.price,
    t.currency,
    t.status,
    t.is_published,
    t.is_featured,
    t.sort_order,
    (SELECT COUNT(*) FROM invitations i WHERE i.template_id = t.id) AS linked_invitations_count,
    t.created_at,
    t.updated_at
  FROM templates t
  LEFT JOIN template_categories c ON c.id = t.category_id
`

export function templatesDatabase(env: EnvBindings): D1DatabaseBinding {
  if (!env.DB) throw new ApiError('DATABASE_UNAVAILABLE', 'Local database binding is not configured.', 503)
  return env.DB
}

function toTemplateRecord(row: TemplateRow): AdminTemplateRecord {
  return {
    id: row.id,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    slug: row.slug,
    categoryId: row.category_id,
    categoryNameAr: row.category_name_ar ?? row.category_id,
    categoryNameEn: row.category_name_en ?? row.category_id,
    descriptionAr: row.description_ar,
    descriptionEn: row.description_en,
    previewImage: row.preview_image,
    demoUrl: row.demo_url,
    price: row.price === null ? null : Number(row.price),
    currency: row.currency,
    status: row.status,
    isPublished: row.is_published === 1,
    isFeatured: row.is_featured === 1,
    sortOrder: row.sort_order,
    linkedInvitationsCount: Number(row.linked_invitations_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function escapeLike(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')
}

function orderByClause(sort: TemplateListFilters['sort']): string {
  switch (sort) {
    case 'newest':
      return 't.created_at DESC, t.sort_order ASC'
    case 'updated':
      return 't.updated_at DESC, t.sort_order ASC'
    case 'price_asc':
      return 'CASE WHEN t.price IS NULL THEN 1 ELSE 0 END ASC, t.price ASC, t.sort_order ASC'
    case 'price_desc':
      return 'CASE WHEN t.price IS NULL THEN 1 ELSE 0 END ASC, t.price DESC, t.sort_order ASC'
    case 'name':
      return 't.name_ar COLLATE NOCASE ASC, t.name_en COLLATE NOCASE ASC'
    case 'sort_order':
    default:
      return 't.sort_order ASC, t.created_at DESC'
  }
}

function mapConstraintError(error: unknown): never {
  if (error instanceof ApiError) throw error
  if (error instanceof Error) {
    if (/UNIQUE constraint/i.test(error.message)) {
      throw new ApiError('TEMPLATE_EXISTS', 'A template with this ID or slug already exists.', 409)
    }
    if (/FOREIGN KEY constraint/i.test(error.message)) {
      throw new ApiError('INVALID_CATEGORY', 'The selected template category does not exist.', 422)
    }
    if (/CHECK constraint/i.test(error.message)) {
      throw new ApiError('VALIDATION_ERROR', 'Template constraints were not satisfied.', 422)
    }
  }
  throw error
}

export async function listTemplateCategories(db: D1DatabaseBinding): Promise<TemplateCategoryItem[]> {
  const rows = await db
    .prepare('SELECT id, slug, name_ar, name_en, sort_order FROM template_categories ORDER BY sort_order ASC, id ASC')
    .all<CategoryRow>()
  return rows.results.map((row) => ({
    id: row.id,
    slug: row.slug,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    sortOrder: row.sort_order,
  }))
}

async function getTemplateSummary(db: D1DatabaseBinding): Promise<AdminTemplateSummary> {
  const row = await db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) AS ready,
        SUM(CASE WHEN status = 'coming_soon' THEN 1 ELSE 0 END) AS coming_soon,
        SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published,
        SUM(CASE WHEN is_published = 0 THEN 1 ELSE 0 END) AS hidden,
        SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END) AS featured
      FROM templates
    `)
    .first<SummaryRow>()
  return {
    total: Number(row?.total ?? 0),
    ready: Number(row?.ready ?? 0),
    comingSoon: Number(row?.coming_soon ?? 0),
    published: Number(row?.published ?? 0),
    hidden: Number(row?.hidden ?? 0),
    featured: Number(row?.featured ?? 0),
  }
}

const publicTemplateSelect = `
  SELECT
    t.id,
    t.name_ar,
    t.name_en,
    t.slug,
    t.category_id,
    c.name_ar AS category_name_ar,
    c.name_en AS category_name_en,
    t.description_ar,
    t.description_en,
    t.preview_image,
    t.demo_url,
    t.price,
    t.currency,
    t.status,
    t.is_featured,
    t.sort_order
  FROM templates t
  LEFT JOIN template_categories c ON c.id = t.category_id
`

function toPublicTemplateRecord(row: PublicTemplateRow): PublicTemplateRecord {
  return {
    id: row.id,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    slug: row.slug,
    categoryId: row.category_id,
    categoryNameAr: row.category_name_ar ?? row.category_id,
    categoryNameEn: row.category_name_en ?? row.category_id,
    descriptionAr: row.description_ar,
    descriptionEn: row.description_en,
    previewImage: row.preview_image,
    demoUrl: row.demo_url,
    price: row.price === null ? null : Number(row.price),
    currency: row.currency,
    status: row.status,
    isFeatured: row.is_featured === 1,
    sortOrder: row.sort_order,
  }
}

export async function listPublicTemplates(db: D1DatabaseBinding, filters: PublicTemplateListFilters): Promise<PublicTemplatesListResult> {
  const conditions: string[] = ['t.is_published = 1']
  const bindings: unknown[] = []

  if (filters.search) {
    const pattern = `%${escapeLike(filters.search)}%`
    conditions.push("(t.name_ar LIKE ? ESCAPE '\\' OR t.name_en LIKE ? ESCAPE '\\' OR t.slug LIKE ? ESCAPE '\\' OR t.description_ar LIKE ? ESCAPE '\\' OR t.description_en LIKE ? ESCAPE '\\')")
    bindings.push(pattern, pattern, pattern, pattern, pattern)
  }
  if (filters.category) {
    conditions.push('t.category_id = ?')
    bindings.push(filters.category)
  }
  if (filters.status) {
    conditions.push('t.status = ?')
    bindings.push(filters.status)
  }
  if (filters.featured !== undefined) {
    conditions.push('t.is_featured = ?')
    bindings.push(filters.featured ? 1 : 0)
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`

  const [rows, categoryRows] = await Promise.all([
    db
      .prepare(`${publicTemplateSelect} ${whereClause} ORDER BY ${orderByClause(filters.sort)}`)
      .bind(...bindings)
      .all<PublicTemplateRow>(),
    db
      .prepare(`
        SELECT
          c.id,
          c.slug,
          c.name_ar,
          c.name_en,
          c.sort_order,
          COUNT(t.id) AS count
        FROM template_categories c
        INNER JOIN templates t ON t.category_id = c.id AND t.is_published = 1
        WHERE c.is_visible = 1
        GROUP BY c.id, c.slug, c.name_ar, c.name_en, c.sort_order
        ORDER BY c.sort_order ASC, c.id ASC
      `)
      .all<PublicCategoryRow>(),
  ])

  const items = rows.results.map(toPublicTemplateRecord)
  const categories: PublicTemplateCategory[] = categoryRows.results.map((row) => ({
    id: row.id,
    slug: row.slug,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    sortOrder: row.sort_order,
    count: Number(row.count ?? 0),
  }))

  return {
    items,
    total: items.length,
    categories,
  }
}

export async function listAdminTemplates(db: D1DatabaseBinding, filters: TemplateListFilters): Promise<AdminTemplatesListResult> {
  const conditions: string[] = []
  const bindings: unknown[] = []

  if (filters.search) {
    const pattern = `%${escapeLike(filters.search)}%`
    conditions.push("(t.name_ar LIKE ? ESCAPE '\\' OR t.name_en LIKE ? ESCAPE '\\' OR t.slug LIKE ? ESCAPE '\\' OR t.description_ar LIKE ? ESCAPE '\\' OR t.description_en LIKE ? ESCAPE '\\')")
    bindings.push(pattern, pattern, pattern, pattern, pattern)
  }
  if (filters.category) {
    conditions.push('t.category_id = ?')
    bindings.push(filters.category)
  }
  if (filters.status) {
    conditions.push('t.status = ?')
    bindings.push(filters.status)
  }
  if (filters.published !== undefined) {
    conditions.push('t.is_published = ?')
    bindings.push(filters.published ? 1 : 0)
  }
  if (filters.featured !== undefined) {
    conditions.push('t.is_featured = ?')
    bindings.push(filters.featured ? 1 : 0)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const countRow = await db.prepare(`SELECT COUNT(*) AS count FROM templates t ${whereClause}`).bind(...bindings).first<{ count: number }>()
  const total = Number(countRow?.count ?? 0)
  const totalPages = Math.max(1, Math.ceil(total / filters.pageSize))
  const safePage = Math.min(filters.page, totalPages)
  const offset = (safePage - 1) * filters.pageSize

  const [rows, summary, categories] = await Promise.all([
    db
      .prepare(`${templateSelect} ${whereClause} ORDER BY ${orderByClause(filters.sort)} LIMIT ? OFFSET ?`)
      .bind(...bindings, filters.pageSize, offset)
      .all<TemplateRow>(),
    getTemplateSummary(db),
    listTemplateCategories(db),
  ])

  return {
    items: rows.results.map(toTemplateRecord),
    total,
    page: safePage,
    pageSize: filters.pageSize,
    totalPages,
    summary,
    categories,
  }
}

export async function getAdminTemplateById(db: D1DatabaseBinding, id: string): Promise<AdminTemplateRecord> {
  const row = await db.prepare(`${templateSelect} WHERE t.id = ?`).bind(id).first<TemplateRow>()
  if (!row) throw new ApiError('NOT_FOUND', 'Template not found.', 404)
  return toTemplateRecord(row)
}

async function assertCategoryExists(db: D1DatabaseBinding, categoryId: string) {
  const found = await db.prepare('SELECT id FROM template_categories WHERE id = ?').bind(categoryId).first<{ id: string }>()
  if (!found) throw new ApiError('INVALID_CATEGORY', `Unknown category: ${categoryId}.`, 422)
}

export async function createAdminTemplate(
  db: D1DatabaseBinding,
  input: NormalizedTemplatePayload,
  timestamps?: { createdAt?: string; updatedAt?: string },
): Promise<AdminTemplateRecord> {
  await assertCategoryExists(db, input.categoryId)
  const id = input.id ?? `tpl-${crypto.randomUUID()}`
  const now = nowIso()
  const createdAt = timestamps?.createdAt ?? now
  const updatedAt = timestamps?.updatedAt ?? now
  try {
    await db
      .prepare(`
        INSERT INTO templates (
          id, name_ar, name_en, slug, category_id,
          description_ar, description_en, preview_image, demo_url,
          price, currency, status, is_published, is_featured,
          sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        id,
        input.nameAr,
        input.nameEn,
        input.slug,
        input.categoryId,
        input.descriptionAr,
        input.descriptionEn,
        input.previewImage,
        input.demoUrl,
        input.price,
        input.currency,
        input.status,
        input.isPublished ? 1 : 0,
        input.isFeatured ? 1 : 0,
        input.sortOrder,
        createdAt,
        updatedAt,
      )
      .run()
  } catch (error) {
    mapConstraintError(error)
  }
  return getAdminTemplateById(db, id)
}

export interface TemplatePatchPayload {
  nameAr?: string
  nameEn?: string
  slug?: string
  categoryId?: string
  descriptionAr?: string
  descriptionEn?: string
  previewImage?: string | null
  demoUrl?: string | null
  price?: number | null
  currency?: string
  status?: TemplateReadinessStatus
  isPublished?: boolean
  isFeatured?: boolean
  sortOrder?: number
}

export async function updateAdminTemplate(db: D1DatabaseBinding, id: string, patch: TemplatePatchPayload): Promise<AdminTemplateRecord> {
  const existing = await getAdminTemplateById(db, id)
  const nextCategoryId = patch.categoryId ?? existing.categoryId
  if (patch.categoryId !== undefined) await assertCategoryExists(db, nextCategoryId)

  const nextPreviewImage = patch.previewImage !== undefined ? normalizeSafeUrlOrPath(patch.previewImage, 'previewImage') : existing.previewImage
  const nextDemoUrl = patch.demoUrl !== undefined ? normalizeSafeUrlOrPath(patch.demoUrl, 'demoUrl') : existing.demoUrl
  assertHasPreviewOrDemo(nextPreviewImage, nextDemoUrl)

  const nextPrice = patch.price !== undefined ? normalizePrice(patch.price) : existing.price
  const updatedAt = nowIso()

  try {
    await db
      .prepare(`
        UPDATE templates
        SET
          name_ar = ?,
          name_en = ?,
          slug = ?,
          category_id = ?,
          description_ar = ?,
          description_en = ?,
          preview_image = ?,
          demo_url = ?,
          price = ?,
          currency = ?,
          status = ?,
          is_published = ?,
          is_featured = ?,
          sort_order = ?,
          updated_at = ?
        WHERE id = ?
      `)
      .bind(
        patch.nameAr ?? existing.nameAr,
        patch.nameEn ?? existing.nameEn,
        patch.slug ?? existing.slug,
        nextCategoryId,
        patch.descriptionAr ?? existing.descriptionAr,
        patch.descriptionEn ?? existing.descriptionEn,
        nextPreviewImage,
        nextDemoUrl,
        nextPrice,
        patch.currency ?? existing.currency,
        patch.status ?? existing.status,
        (patch.isPublished ?? existing.isPublished) ? 1 : 0,
        (patch.isFeatured ?? existing.isFeatured) ? 1 : 0,
        patch.sortOrder ?? existing.sortOrder,
        updatedAt,
        id,
      )
      .run()
  } catch (error) {
    mapConstraintError(error)
  }
  return getAdminTemplateById(db, id)
}

async function countLinkedCustomerRecords(db: D1DatabaseBinding, templateId: string): Promise<number> {
  const invRow = await db.prepare('SELECT COUNT(*) AS count FROM invitations WHERE template_id = ?').bind(templateId).first<{ count: number }>()
  let linkedCount = Number(invRow?.count ?? 0)
  const ordersTable = await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'orders'").first<{ name: string }>()
  if (ordersTable) {
    const columns = await db.prepare("PRAGMA table_info('orders')").all<{ name: string }>()
    if (columns.results.some((column) => column.name === 'template_id')) {
      const orderRow = await db.prepare('SELECT COUNT(*) AS count FROM orders WHERE template_id = ?').bind(templateId).first<{ count: number }>()
      linkedCount += Number(orderRow?.count ?? 0)
    }
  }
  return linkedCount
}

export async function deleteAdminTemplate(db: D1DatabaseBinding, id: string): Promise<{ deleted: true; id: string }> {
  await getAdminTemplateById(db, id)
  const linkedCount = await countLinkedCustomerRecords(db, id)
  if (linkedCount > 0) {
    throw new ApiError('TEMPLATE_IN_USE', 'This template is linked to customer invitations or orders and cannot be deleted. Hide it instead.', 409)
  }
  try {
    const result = await db.prepare('DELETE FROM templates WHERE id = ?').bind(id).run()
    if (!result.meta?.changes) throw new ApiError('NOT_FOUND', 'Template not found.', 404)
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof Error && /FOREIGN KEY constraint/i.test(error.message)) {
      throw new ApiError('TEMPLATE_IN_USE', 'This template is linked to customer records and cannot be deleted. Hide it instead.', 409)
    }
    throw error
  }
  return { deleted: true, id }
}

export async function bulkImportAdminTemplates(
  db: D1DatabaseBinding,
  rawItems: Record<string, unknown>[],
  skipExisting: boolean,
): Promise<AdminTemplateBulkImportResult> {
  const [categoryRows, existingRows] = await Promise.all([
    db.prepare('SELECT id FROM template_categories').all<{ id: string }>(),
    db.prepare('SELECT id, lower(slug) AS slug FROM templates').all<{ id: string; slug: string }>(),
  ])
  const validCategories = new Set(categoryRows.results.map((row) => row.id))
  const seenIds = new Set(existingRows.results.map((row) => row.id))
  const seenSlugs = new Set(existingRows.results.map((row) => row.slug))

  const errors: AdminTemplateBulkImportError[] = []
  const importedIds: string[] = []
  let skipped = 0
  const now = nowIso()

  for (let index = 0; index < rawItems.length; index++) {
    const rawItem = rawItems[index]
    const rawSlug = typeof rawItem.slug === 'string' ? rawItem.slug.trim().toLowerCase() : ''
    try {
      const normalized = normalizeTemplateCreateInput(rawItem)
      if (!validCategories.has(normalized.categoryId)) {
        errors.push({ index, slug: normalized.slug, code: 'INVALID_CATEGORY', message: `Unknown category: ${normalized.categoryId}.` })
        continue
      }
      const id = normalized.id ?? `tpl-${crypto.randomUUID()}`
      if (seenIds.has(id) || seenSlugs.has(normalized.slug)) {
        if (skipExisting) {
          skipped += 1
        } else {
          errors.push({ index, slug: normalized.slug, code: 'TEMPLATE_EXISTS', message: 'A template with this ID or slug already exists.' })
        }
        continue
      }
      const result = await db
        .prepare(`
          INSERT OR IGNORE INTO templates (
            id, name_ar, name_en, slug, category_id,
            description_ar, description_en, preview_image, demo_url,
            price, currency, status, is_published, is_featured,
            sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          id,
          normalized.nameAr,
          normalized.nameEn,
          normalized.slug,
          normalized.categoryId,
          normalized.descriptionAr,
          normalized.descriptionEn,
          normalized.previewImage,
          normalized.demoUrl,
          normalized.price,
          normalized.currency,
          normalized.status,
          normalized.isPublished ? 1 : 0,
          normalized.isFeatured ? 1 : 0,
          normalized.sortOrder,
          now,
          now,
        )
        .run()
      if (result.meta?.changes === 1) {
        seenIds.add(id)
        seenSlugs.add(normalized.slug)
        importedIds.push(id)
      } else {
        skipped += 1
      }
    } catch (error) {
      const code = error instanceof ApiError ? error.code : 'VALIDATION_ERROR'
      const message = error instanceof Error ? error.message : 'Invalid template record.'
      errors.push({ index, slug: rawSlug, code, message })
    }
  }

  const importedItems: AdminTemplateRecord[] = []
  for (const id of importedIds) {
    importedItems.push(await getAdminTemplateById(db, id))
  }

  return {
    imported: importedItems.length,
    skipped,
    failed: errors.length,
    errors,
    items: importedItems,
  }
}

export async function bulkPublishAdminTemplates(
  db: D1DatabaseBinding,
  ids: string[],
  isPublished: boolean,
): Promise<AdminTemplateBulkPublishResult> {
  const uniqueIds = [...new Set(ids)]
  const placeholders = uniqueIds.map(() => '?').join(', ')
  const result = await db
    .prepare(`UPDATE templates SET is_published = ?, updated_at = ? WHERE id IN (${placeholders})`)
    .bind(isPublished ? 1 : 0, nowIso(), ...uniqueIds)
    .run()
  return {
    updated: Number(result.meta?.changes ?? 0),
    isPublished,
  }
}
