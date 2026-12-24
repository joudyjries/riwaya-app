import type {
  AdminCategoriesListResult,
  AdminCategoriesSummary,
  AdminCategoryPatchInput,
  AdminCategoryRecord,
  PublicCategoriesListResult,
  PublicCategoryRecord,
} from '../../../../packages/shared/src/categories'
import { ApiError } from '../../errors/api-error'
import { nowIso } from '../auth/tokens'
import type { D1DatabaseBinding, EnvBindings } from '../../types/env'
import type { AdminCategoryListFilters } from './schemas'

interface CategoryDbRow {
  id: string
  slug: string
  name_ar: string
  name_en: string
  description_ar: string
  description_en: string
  cover_image: string | null
  sort_order: number
  is_visible: number
  templates_count: number
  published_templates_count: number
  created_at: string
  updated_at: string
}

interface CategoriesSummaryRow {
  total: number
  visible: number | null
  hidden: number | null
  with_templates: number | null
}

const categorySelect = `
  SELECT
    c.id,
    c.slug,
    c.name_ar,
    c.name_en,
    c.description_ar,
    c.description_en,
    c.cover_image,
    c.sort_order,
    c.is_visible,
    (SELECT COUNT(*) FROM templates t WHERE t.category_id = c.id) AS templates_count,
    (SELECT COUNT(*) FROM templates t WHERE t.category_id = c.id AND t.is_published = 1) AS published_templates_count,
    c.created_at,
    c.updated_at
  FROM template_categories c
`

export function categoriesDatabase(env: EnvBindings): D1DatabaseBinding {
  if (!env.DB) throw new ApiError('DATABASE_UNAVAILABLE', 'Local database binding is not configured.', 503)
  return env.DB
}

function toPublicCategory(row: CategoryDbRow): PublicCategoryRecord {
  return {
    id: row.id,
    slug: row.slug,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    descriptionAr: row.description_ar ?? '',
    descriptionEn: row.description_en ?? '',
    coverImage: row.cover_image ?? null,
    sortOrder: Number(row.sort_order ?? 0),
    publishedTemplatesCount: Number(row.published_templates_count ?? 0),
  }
}

function toAdminCategory(row: CategoryDbRow): AdminCategoryRecord {
  return {
    ...toPublicCategory(row),
    isVisible: row.is_visible === 1,
    templatesCount: Number(row.templates_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function escapeLike(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')
}

function orderByClause(sort: AdminCategoryListFilters['sort']): string {
  switch (sort) {
    case 'name':
      return 'c.name_ar COLLATE NOCASE ASC, c.name_en COLLATE NOCASE ASC'
    case 'templates_desc':
      return 'templates_count DESC, c.sort_order ASC, c.id ASC'
    case 'sort_order':
    default:
      return 'c.sort_order ASC, c.id ASC'
  }
}

function mapCategoryConstraintError(error: unknown): never {
  if (error instanceof ApiError) throw error
  if (error instanceof Error && /UNIQUE constraint/i.test(error.message)) {
    throw new ApiError('CATEGORY_EXISTS', 'A category with this ID or slug already exists.', 409)
  }
  throw error
}

async function getCategoriesSummary(db: D1DatabaseBinding): Promise<AdminCategoriesSummary> {
  const row = await db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN c.is_visible = 1 THEN 1 ELSE 0 END) AS visible,
        SUM(CASE WHEN c.is_visible = 0 THEN 1 ELSE 0 END) AS hidden,
        SUM(CASE WHEN EXISTS (SELECT 1 FROM templates t WHERE t.category_id = c.id) THEN 1 ELSE 0 END) AS with_templates
      FROM template_categories c
    `)
    .first<CategoriesSummaryRow>()
  return {
    total: Number(row?.total ?? 0),
    visible: Number(row?.visible ?? 0),
    hidden: Number(row?.hidden ?? 0),
    withTemplates: Number(row?.with_templates ?? 0),
  }
}

export async function listPublicCategories(db: D1DatabaseBinding): Promise<PublicCategoriesListResult> {
  const rows = await db
    .prepare(`${categorySelect} WHERE c.is_visible = 1 ORDER BY c.sort_order ASC, c.id ASC`)
    .all<CategoryDbRow>()
  const items = rows.results.map(toPublicCategory)
  return { items, total: items.length }
}

export async function listAdminCategories(db: D1DatabaseBinding, filters: AdminCategoryListFilters): Promise<AdminCategoriesListResult> {
  const conditions: string[] = []
  const bindings: unknown[] = []

  if (filters.search) {
    const pattern = `%${escapeLike(filters.search)}%`
    conditions.push("(c.name_ar LIKE ? ESCAPE '\\' OR c.name_en LIKE ? ESCAPE '\\' OR c.slug LIKE ? ESCAPE '\\' OR c.description_ar LIKE ? ESCAPE '\\' OR c.description_en LIKE ? ESCAPE '\\')")
    bindings.push(pattern, pattern, pattern, pattern, pattern)
  }
  if (filters.visible !== undefined) {
    conditions.push('c.is_visible = ?')
    bindings.push(filters.visible ? 1 : 0)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const [rows, summary] = await Promise.all([
    db
      .prepare(`${categorySelect} ${whereClause} ORDER BY ${orderByClause(filters.sort)}`)
      .bind(...bindings)
      .all<CategoryDbRow>(),
    getCategoriesSummary(db),
  ])

  const items = rows.results.map(toAdminCategory)
  return {
    items,
    total: items.length,
    summary,
  }
}

export async function getAdminCategoryById(db: D1DatabaseBinding, id: string): Promise<AdminCategoryRecord> {
  const row = await db.prepare(`${categorySelect} WHERE c.id = ?`).bind(id).first<CategoryDbRow>()
  if (!row) throw new ApiError('NOT_FOUND', 'Category not found.', 404)
  return toAdminCategory(row)
}

export async function createAdminCategory(
  db: D1DatabaseBinding,
  input: {
    id: string
    slug: string
    nameAr: string
    nameEn: string
    descriptionAr: string
    descriptionEn: string
    coverImage: string | null
    sortOrder: number
    isVisible: boolean
  },
): Promise<AdminCategoryRecord> {
  const now = nowIso()
  try {
    await db
      .prepare(`
        INSERT INTO template_categories (
          id, slug, name_ar, name_en, description_ar, description_en, cover_image, sort_order, is_visible, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        input.id,
        input.slug,
        input.nameAr,
        input.nameEn,
        input.descriptionAr,
        input.descriptionEn,
        input.coverImage,
        input.sortOrder,
        input.isVisible ? 1 : 0,
        now,
        now,
      )
      .run()
  } catch (error) {
    mapCategoryConstraintError(error)
  }
  return getAdminCategoryById(db, input.id)
}

export async function updateAdminCategory(db: D1DatabaseBinding, id: string, patch: AdminCategoryPatchInput): Promise<AdminCategoryRecord> {
  const existing = await getAdminCategoryById(db, id)
  const now = nowIso()
  try {
    await db
      .prepare(`
        UPDATE template_categories
        SET
          slug = ?,
          name_ar = ?,
          name_en = ?,
          description_ar = ?,
          description_en = ?,
          cover_image = ?,
          sort_order = ?,
          is_visible = ?,
          updated_at = ?
        WHERE id = ?
      `)
      .bind(
        patch.slug ?? existing.slug,
        patch.nameAr ?? existing.nameAr,
        patch.nameEn ?? existing.nameEn,
        patch.descriptionAr ?? existing.descriptionAr,
        patch.descriptionEn ?? existing.descriptionEn,
        patch.coverImage !== undefined ? patch.coverImage : existing.coverImage,
        patch.sortOrder ?? existing.sortOrder,
        (patch.isVisible ?? existing.isVisible) ? 1 : 0,
        now,
        id,
      )
      .run()
  } catch (error) {
    mapCategoryConstraintError(error)
  }
  return getAdminCategoryById(db, id)
}

export async function deleteAdminCategory(db: D1DatabaseBinding, id: string): Promise<{ deleted: true; id: string }> {
  await getAdminCategoryById(db, id)
  const linked = await db.prepare('SELECT COUNT(*) AS count FROM templates WHERE category_id = ?').bind(id).first<{ count: number }>()
  if (Number(linked?.count ?? 0) > 0) {
    throw new ApiError('CATEGORY_IN_USE', 'This category is linked to existing templates and cannot be deleted. Hide it instead.', 409)
  }
  const result = await db.prepare('DELETE FROM template_categories WHERE id = ?').bind(id).run()
  if (!result.meta?.changes) throw new ApiError('NOT_FOUND', 'Category not found.', 404)
  return { deleted: true, id }
}
