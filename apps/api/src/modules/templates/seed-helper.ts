import type { TemplateReadinessStatus } from '../../../../packages/shared/src/templates'
import type { D1DatabaseBinding } from '../../types/env'

export interface SeedTemplateInput {
  id: string
  nameAr: string
  nameEn: string
  slug: string
  categoryId: string
  descriptionAr: string
  descriptionEn: string
  previewImage: string | null
  demoUrl: string | null
  price: number | null
  currency: string
  status: TemplateReadinessStatus
  isPublished: boolean
  isFeatured: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export async function seedTemplateIfMissing(db: D1DatabaseBinding, item: SeedTemplateInput): Promise<'imported' | 'skipped'> {
  const existing = await db
    .prepare('SELECT id FROM templates WHERE id = ? OR lower(slug) = lower(?) LIMIT 1')
    .bind(item.id, item.slug)
    .first<{ id: string }>()
  if (existing) return 'skipped'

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
      item.id,
      item.nameAr,
      item.nameEn,
      item.slug,
      item.categoryId,
      item.descriptionAr,
      item.descriptionEn,
      item.previewImage,
      item.demoUrl,
      item.price,
      item.currency,
      item.status,
      item.isPublished ? 1 : 0,
      item.isFeatured ? 1 : 0,
      item.sortOrder,
      item.createdAt,
      item.updatedAt,
    )
    .run()
  return result.meta?.changes === 1 ? 'imported' : 'skipped'
}
