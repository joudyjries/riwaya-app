import path from 'node:path'
import process from 'node:process'
import { getPlatformProxy } from 'wrangler'
import type { D1DatabaseBinding } from '../apps/api/src/types/env'

interface SeedCategorySpec {
  id: string
  slug: string
  nameAr: string
  nameEn: string
  descriptionAr: string
  descriptionEn: string
  sortOrder: number
}

const websiteCategories: SeedCategorySpec[] = [
  {
    id: 'wedding',
    slug: 'wedding',
    nameAr: 'زفاف',
    nameEn: 'Wedding',
    descriptionAr: 'بداية العمر معًا.',
    descriptionEn: 'The start of forever.',
    sortOrder: 1,
  },
  {
    id: 'engagement',
    slug: 'engagement',
    nameAr: 'خطوبة',
    nameEn: 'Engagement',
    descriptionAr: 'وعدٌ يستحق الاحتفال.',
    descriptionEn: 'A promise worth celebrating.',
    sortOrder: 2,
  },
  {
    id: 'graduation',
    slug: 'graduation',
    nameAr: 'تخرج',
    nameEn: 'Graduation',
    descriptionAr: 'لإنجازٍ يشبه أحلامك.',
    descriptionEn: 'For the dreams you made real.',
    sortOrder: 3,
  },
  {
    id: 'birth',
    slug: 'birth',
    nameAr: 'مولود جديد',
    nameEn: 'New baby',
    descriptionAr: 'أهلًا بأجمل البدايات.',
    descriptionEn: 'The sweetest new beginning.',
    sortOrder: 4,
  },
  {
    id: 'birthday',
    slug: 'birthday',
    nameAr: 'عيد ميلاد',
    nameEn: 'Birthday',
    descriptionAr: 'عامٌ جديد، حكاية أجمل.',
    descriptionEn: 'A new year. A new story.',
    sortOrder: 5,
  },
  {
    id: 'opening',
    slug: 'opening',
    nameAr: 'افتتاح',
    nameEn: 'Opening',
    descriptionAr: 'خطوتك الأولى نحو الحلم.',
    descriptionEn: 'Open the doors to possibility.',
    sortOrder: 6,
  },
  {
    id: 'conference',
    slug: 'conference',
    nameAr: 'مؤتمر',
    nameEn: 'Conference',
    descriptionAr: 'حيث تلتقي الأفكار.',
    descriptionEn: 'Where ideas come together.',
    sortOrder: 7,
  },
  {
    id: 'special',
    slug: 'special',
    nameAr: 'مناسبة خاصة',
    nameEn: 'Special occasion',
    descriptionAr: 'كلّ ما يستحقّ أن يُروى.',
    descriptionEn: 'For everything worth remembering.',
    sortOrder: 8,
  },
]

async function main() {
  const configPath = path.resolve('apps/api/wrangler.jsonc')
  const persistPath = path.resolve('apps/api/.wrangler/state/v3')
  const proxy = await getPlatformProxy<{ DB?: D1DatabaseBinding }>({
    configPath,
    persist: { path: persistPath },
  })

  try {
    const db = proxy.env.DB
    if (!db) {
      throw new Error('Local D1 binding DB is not available. Run npm run db:migrate:local first.')
    }

    const now = new Date().toISOString()
    let imported = 0
    let enriched = 0
    let skipped = 0

    for (const category of websiteCategories) {
      const existing = await db
        .prepare('SELECT id, description_ar, description_en FROM template_categories WHERE id = ? OR lower(slug) = lower(?) LIMIT 1')
        .bind(category.id, category.slug)
        .first<{ id: string; description_ar: string | null; description_en: string | null }>()

      if (!existing) {
        await db
          .prepare(`
            INSERT INTO template_categories (
              id, slug, name_ar, name_en, description_ar, description_en, cover_image, sort_order, is_visible, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 1, ?, ?)
          `)
          .bind(
            category.id,
            category.slug,
            category.nameAr,
            category.nameEn,
            category.descriptionAr,
            category.descriptionEn,
            category.sortOrder,
            now,
            now,
          )
          .run()
        imported += 1
        continue
      }

      const needsAr = !existing.description_ar?.trim()
      const needsEn = !existing.description_en?.trim()
      if (needsAr || needsEn) {
        await db
          .prepare(`
            UPDATE template_categories
            SET
              description_ar = CASE WHEN trim(coalesce(description_ar, '')) = '' THEN ? ELSE description_ar END,
              description_en = CASE WHEN trim(coalesce(description_en, '')) = '' THEN ? ELSE description_en END,
              updated_at = ?
            WHERE id = ?
          `)
          .bind(category.descriptionAr, category.descriptionEn, now, existing.id)
          .run()
        enriched += 1
      } else {
        skipped += 1
      }
    }

    const totalRow = await db.prepare('SELECT COUNT(*) AS count FROM template_categories').first<{ count: number }>()
    console.log(
      JSON.stringify(
        {
          totalWebsiteCategories: websiteCategories.length,
          imported,
          enriched,
          skipped,
          totalInDatabase: Number(totalRow?.count ?? 0),
        },
        null,
        2,
      ),
    )
  } finally {
    await proxy.dispose()
  }
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
