import { existsSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { getPlatformProxy } from 'wrangler'
import { SITE_CURRENCY } from '../src/config/currency'
import { templateCatalog } from '../src/features/templates/data'
import { galleryDesigns } from '../src/features/templates/gallery-designs'
import { seedTemplateIfMissing, type SeedTemplateInput } from '../apps/api/src/modules/templates/seed-helper'
import type { D1DatabaseBinding } from '../apps/api/src/types/env'

function toIsoDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T00:00:00.000Z`
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? '2026-12-24T00:00:00.000Z' : new Date(parsed).toISOString()
}

function resolvePublicAsset(relativeWebPath: string | null): { path: string | null; missing: boolean } {
  if (!relativeWebPath) return { path: null, missing: false }
  if (!relativeWebPath.startsWith('/')) return { path: relativeWebPath, missing: false }
  const diskPath = path.resolve('public', relativeWebPath.slice(1))
  return { path: relativeWebPath, missing: !existsSync(diskPath) }
}

function collectExistingTemplates(): { records: SeedTemplateInput[]; missingAssets: Array<{ id: string; slug: string; path: string }> } {
  const records: SeedTemplateInput[] = []
  const missingAssets: Array<{ id: string; slug: string; path: string }> = []
  let sortOrder = 1

  for (const template of templateCatalog) {
    const coverCheck = resolvePublicAsset(template.coverImage ?? null)
    if (coverCheck.missing && coverCheck.path) {
      missingAssets.push({ id: template.id, slug: template.slug, path: coverCheck.path })
    }
    records.push({
      id: template.id,
      nameAr: template.name.ar,
      nameEn: template.name.en,
      slug: template.slug.toLowerCase(),
      categoryId: template.categoryIds[0],
      descriptionAr: template.description.ar,
      descriptionEn: template.description.en,
      previewImage: coverCheck.path,
      demoUrl: template.demoUrl ?? null,
      price: template.price ?? null,
      currency: template.currency ?? SITE_CURRENCY,
      status: template.status === 'ready' ? 'ready' : 'coming_soon',
      isPublished: template.isPublished,
      isFeatured: template.isFeatured,
      sortOrder: sortOrder++,
      createdAt: toIsoDate(template.createdAt),
      updatedAt: toIsoDate(template.updatedAt),
    })
  }

  for (const design of galleryDesigns) {
    const previewPath = `${design.image}-720.webp`
    const coverCheck = resolvePublicAsset(previewPath)
    if (coverCheck.missing && coverCheck.path) {
      missingAssets.push({ id: design.id, slug: design.id, path: coverCheck.path })
    }
    records.push({
      id: design.id,
      nameAr: design.name.ar,
      nameEn: design.name.en,
      slug: design.id.toLowerCase(),
      categoryId: design.category,
      descriptionAr: `تصميم «${design.name.ar}» (${design.reference}) من مجموعة رِواية، يُجهّز بأسماء مناسبتك وتفاصيلها.`,
      descriptionEn: `The ${design.name.en} design (${design.reference}) from Riwaya, prepared with your occasion’s names and details.`,
      previewImage: coverCheck.path,
      demoUrl: null,
      price: null,
      currency: SITE_CURRENCY,
      status: 'coming_soon',
      isPublished: true,
      isFeatured: design.featured,
      sortOrder: sortOrder++,
      createdAt: '2026-12-21T00:00:00.000Z',
      updatedAt: '2026-12-21T00:00:00.000Z',
    })
  }

  return { records, missingAssets }
}

const proxy = await getPlatformProxy<{ DB: D1DatabaseBinding }>({
  configPath: path.resolve('apps/api/wrangler.jsonc'),
  persist: { path: path.resolve('apps/api/.wrangler/state/v3') },
})

try {
  const db = proxy.env.DB
  const tables = (await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all<{ name: string }>()).results.map((row) => row.name)
  if (!tables.includes('templates') || !tables.includes('template_categories')) {
    throw new Error('The templates tables do not exist in local D1 yet. Run npm.cmd run db:migrate:local first.')
  }

  const { records, missingAssets } = collectExistingTemplates()
  let imported = 0
  let skipped = 0
  const errors: Array<{ id: string; slug: string; reason: string }> = []

  for (const item of records) {
    try {
      const outcome = await seedTemplateIfMissing(db, item)
      if (outcome === 'imported') imported += 1
      else skipped += 1
    } catch (error) {
      errors.push({
        id: item.id,
        slug: item.slug,
        reason: error instanceof Error ? error.message : 'Unknown import error.',
      })
    }
  }

  const dbSummary = await db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) AS ready,
        SUM(CASE WHEN status = 'coming_soon' THEN 1 ELSE 0 END) AS comingSoon,
        SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published,
        SUM(CASE WHEN is_published = 0 THEN 1 ELSE 0 END) AS hidden,
        SUM(CASE WHEN preview_image IS NOT NULL AND demo_url IS NULL THEN 1 ELSE 0 END) AS imageOnly,
        SUM(CASE WHEN preview_image IS NULL AND demo_url IS NOT NULL THEN 1 ELSE 0 END) AS linkOnly,
        SUM(CASE WHEN preview_image IS NOT NULL AND demo_url IS NOT NULL THEN 1 ELSE 0 END) AS imageAndLink
      FROM templates
    `)
    .first<Record<string, number>>()

  console.log(
    JSON.stringify(
      {
        target: 'local D1 (apps/api/.wrangler/state/v3)',
        totalScanned: records.length,
        imported,
        skipped,
        errorsCount: errors.length,
        errors,
        missingAssets,
        databaseSummary: dbSummary,
      },
      null,
      2,
    ),
  )

  if (errors.length > 0) process.exitCode = 1
} finally {
  await proxy.dispose()
}
