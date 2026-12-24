import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { bootstrapLocalAdmin } from '../src/modules/auth/bootstrap'
import { seedTemplateIfMissing } from '../src/modules/templates/repository'
import type { D1DatabaseBinding } from '../src/types/env'
import type { AuthResult } from '../../../packages/shared/src/auth'
import type {
  AdminTemplateBulkImportResult,
  AdminTemplateBulkPublishResult,
  AdminTemplateRecord,
  AdminTemplatesListResult,
  AdminTemplateUploadResult,
  PublicTemplatesListResult,
} from '../../../packages/shared/src/templates'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

let runtime: Miniflare
let db: D1DatabaseBinding & { exec: (sql: string) => Promise<unknown> }

const origin = 'http://127.0.0.1:5160'
const adminPassword = 'Isolated template admin passphrase 2026'
const customerPassword = 'Isolated template customer passphrase 2026'

interface BrowserSession {
  cookie: string
  csrf: string
}

const admin: BrowserSession = { cookie: '', csrf: '' }
const customer: BrowserSession = { cookie: '', csrf: '' }

type Envelope<T> = { success: boolean; data: T; error?: { code: string; message: string } }

async function runMigration(filePath: string) {
  const sql = await readFile(filePath, 'utf8')
  const cleaned = sql.replace(/--[^\n]*/g, '')
  const triggers = cleaned.match(/CREATE TRIGGER[\s\S]*?END;/g) ?? []
  const statements = [
    ...cleaned
      .replace(/CREATE TRIGGER[\s\S]*?END;/g, '')
      .split(';')
      .filter((part) => part.trim())
      .map((part) => `${part};`),
    ...triggers,
  ]
  for (const statement of statements) {
    await db.exec(statement.replace(/\s+/g, ' ').trim())
  }
}

async function apiRequest<T = Record<string, unknown>>(
  path: string,
  method = 'GET',
  body?: unknown,
  session?: BrowserSession,
  extraHeaders: Record<string, string> = {},
) {
  const publicFlow = ['/auth/login', '/auth/activate'].includes(path)
  const headers: Record<string, string> = {
    Origin: origin,
    'Content-Type': 'application/json',
    'X-Riwaya-CSRF': publicFlow ? '1' : session?.csrf || '1',
    ...extraHeaders,
  }
  if (session?.cookie) headers.Cookie = session.cookie
  const response = await runtime.dispatchFetch(`http://127.0.0.1:8787/api/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const setCookie = response.headers.get('set-cookie')
  if (session && setCookie) session.cookie = setCookie.split(';')[0]
  const json = await response.json() as Envelope<T>
  if (session && json.success && (json.data as AuthResult).csrfToken) {
    session.csrf = (json.data as AuthResult).csrfToken
  }
  return { response, json }
}

const minimalPngBytes = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
])

before(async () => {
  const bundled = await build({
    entryPoints: [path.resolve(repoRoot, 'apps/api/src/index.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    external: ['node:crypto'],
    tsconfig: path.resolve(repoRoot, 'apps/api/tsconfig.json'),
  })
  runtime = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: bundled.outputFiles[0].text,
      compatibilityDate: '2025-10-01',
      compatibilityFlags: ['nodejs_compat'],
      d1Databases: { DB: 'isolated-templates-tests' },
      r2Buckets: { MEDIA_BUCKET: 'isolated-templates-media' },
      bindings: {
        ENVIRONMENT: 'test',
        APP_ORIGIN: origin,
        CORS_ALLOWED_ORIGINS: origin,
        AUTH_RATE_LIMIT: '100',
      },
    }),
  )
  db = await runtime.getD1Database('DB') as unknown as typeof db
  await runMigration(path.resolve(repoRoot, 'database/migrations/0001_local_accounts.sql'))
  await runMigration(path.resolve(repoRoot, 'database/migrations/0002_templates_management.sql'))
  await runMigration(path.resolve(repoRoot, 'database/migrations/0005_categories_management.sql'))
  await bootstrapLocalAdmin(db, 'Template Admin', 'tpl-admin@example.test', adminPassword)

  const loginRes = await apiRequest<AuthResult>('/auth/login', 'POST', { identifier: 'tpl-admin@example.test', password: adminPassword, remember: false }, admin)
  assert.equal(loginRes.response.status, 200)

  const createdCustomer = await apiRequest<{ link: string }>('/admin/customers', 'POST', {
    displayName: 'Template Customer',
    email: 'tpl-customer@example.test',
    language: 'ar',
  }, admin)
  assert.equal(createdCustomer.response.status, 201)
  const activationToken = new URL(createdCustomer.json.data.link).hash.slice(7)
  assert.equal((await apiRequest('/auth/activate', 'POST', { token: activationToken, password: customerPassword })).response.status, 200)
  assert.equal((await apiRequest<AuthResult>('/auth/login', 'POST', { identifier: 'tpl-customer@example.test', password: customerPassword, remember: false }, customer)).response.status, 200)
})

after(async () => {
  await runtime?.dispose()
})

test('admin template routes reject unauthenticated and customer requests', async () => {
  assert.equal((await apiRequest('/admin/templates')).response.status, 401)
  assert.equal((await apiRequest('/admin/templates', 'GET', undefined, customer)).response.status, 403)
  assert.equal((await apiRequest('/admin/templates', 'POST', {
    nameAr: 'تجربة',
    nameEn: 'Trial',
    slug: 'customer-blocked',
    categoryId: 'wedding',
    demoUrl: '/invite/noor-wedding',
  }, customer)).response.status, 403)
})

let linkOnlyId = ''
let imageOnlyId = ''
let combinedId = ''

test('admin can create link-only, image-only, and link+image templates with validation and duplicate protection', async () => {
  const linkOnly = await apiRequest<{ template: AdminTemplateRecord }>('/admin/templates', 'POST', {
    nameAr: 'قالب رابط فقط',
    nameEn: 'Link Only Template',
    slug: 'link-only-template',
    categoryId: 'wedding',
    demoUrl: 'https://invite-wdding.vercel.app/',
    status: 'ready',
    isPublished: false,
    sortOrder: 1,
  }, admin)
  assert.equal(linkOnly.response.status, 201)
  linkOnlyId = linkOnly.json.data.template.id
  assert.equal(linkOnly.json.data.template.previewImage, null)
  assert.equal(linkOnly.json.data.template.demoUrl, 'https://invite-wdding.vercel.app/')
  assert.equal(linkOnly.json.data.template.status, 'ready')
  assert.equal(linkOnly.json.data.template.isPublished, false)

  const imageOnly = await apiRequest<{ template: AdminTemplateRecord }>('/admin/templates', 'POST', {
    nameAr: 'قالب صورة فقط',
    nameEn: 'Image Only Template',
    slug: 'image-only-template',
    categoryId: 'engagement',
    previewImage: '/images/gallery/v2/design-22-720.webp',
    status: 'coming_soon',
    isPublished: true,
    isFeatured: true,
    price: 4500.5,
    sortOrder: 2,
  }, admin)
  assert.equal(imageOnly.response.status, 201)
  imageOnlyId = imageOnly.json.data.template.id
  assert.equal(imageOnly.json.data.template.demoUrl, null)
  assert.equal(imageOnly.json.data.template.isPublished, true)

  const combined = await apiRequest<{ template: AdminTemplateRecord }>('/admin/templates', 'POST', {
    nameAr: 'قالب متكامل',
    nameEn: 'Combined Template',
    slug: 'combined-template',
    categoryId: 'graduation',
    previewImage: '/templates/safha-01.svg',
    demoUrl: '/invite/safha-graduation',
    status: 'ready',
    isPublished: true,
    price: 3549.15,
    sortOrder: 3,
  }, admin)
  assert.equal(combined.response.status, 201)
  combinedId = combined.json.data.template.id

  const missingBoth = await apiRequest('/admin/templates', 'POST', {
    nameAr: 'بدون وسائط',
    nameEn: 'No Media',
    slug: 'no-media-template',
    categoryId: 'wedding',
  }, admin)
  assert.equal(missingBoth.response.status, 422)
  assert.equal(missingBoth.json.error?.code, 'MEDIA_OR_DEMO_REQUIRED')

  const base64Rejected = await apiRequest('/admin/templates', 'POST', {
    nameAr: 'قاعدة 64',
    nameEn: 'Base64 Blocked',
    slug: 'base64-blocked',
    categoryId: 'wedding',
    previewImage: 'data:image/png;base64,iVBORw0KGgo=',
  }, admin)
  assert.equal(base64Rejected.response.status, 422)
  assert.equal(base64Rejected.json.error?.code, 'BASE64_NOT_ALLOWED')

  const duplicateSlug = await apiRequest('/admin/templates', 'POST', {
    nameAr: 'مكرر',
    nameEn: 'Duplicate',
    slug: 'LINK-ONLY-TEMPLATE',
    categoryId: 'wedding',
    demoUrl: '/invite/noor-wedding',
  }, admin)
  assert.equal(duplicateSlug.response.status, 409)
  assert.equal(duplicateSlug.json.error?.code, 'TEMPLATE_EXISTS')

  const invalidCategory = await apiRequest('/admin/templates', 'POST', {
    nameAr: 'تصنيف خاطئ',
    nameEn: 'Invalid Category',
    slug: 'bad-category-template',
    categoryId: 'unknown-category',
    demoUrl: '/invite/noor-wedding',
  }, admin)
  assert.equal(invalidCategory.response.status, 422)
  assert.equal(invalidCategory.json.error?.code, 'INVALID_CATEGORY')
})

test('list supports search, filtering, sorting, and single get plus patch upgrades image-only template with link', async () => {
  const listRes = await apiRequest<AdminTemplatesListResult>('/admin/templates?status=ready&sort=price_desc', 'GET', undefined, admin)
  assert.equal(listRes.response.status, 200)
  assert.equal(listRes.json.data.total, 2)
  assert.equal(listRes.json.data.summary.total, 3)
  assert.equal(listRes.json.data.categories.length, 8)
  assert.equal(listRes.json.data.items[0].id, combinedId)

  const searchRes = await apiRequest<AdminTemplatesListResult>('/admin/templates?search=صورة&category=engagement&published=true', 'GET', undefined, admin)
  assert.equal(searchRes.response.status, 200)
  assert.equal(searchRes.json.data.items.length, 1)
  assert.equal(searchRes.json.data.items[0].id, imageOnlyId)

  const getOne = await apiRequest<{ template: AdminTemplateRecord }>(`/admin/templates/${imageOnlyId}`, 'GET', undefined, admin)
  assert.equal(getOne.response.status, 200)
  assert.equal(getOne.json.data.template.slug, 'image-only-template')

  const upgraded = await apiRequest<{ template: AdminTemplateRecord }>(`/admin/templates/${imageOnlyId}`, 'PATCH', {
    demoUrl: '/invite/rimal-engagement',
    status: 'ready',
  }, admin)
  assert.equal(upgraded.response.status, 200)
  assert.equal(upgraded.json.data.template.demoUrl, '/invite/rimal-engagement')
  assert.equal(upgraded.json.data.template.status, 'ready')

  const clearBoth = await apiRequest(`/admin/templates/${linkOnlyId}`, 'PATCH', { demoUrl: null }, admin)
  assert.equal(clearBoth.response.status, 422)
  assert.equal(clearBoth.json.error?.code, 'MEDIA_OR_DEMO_REQUIRED')
})

test('bulk publish, bulk import, and idempotent seeding never overwrite admin edits', async () => {
  const bulkPub = await apiRequest<AdminTemplateBulkPublishResult>('/admin/templates/bulk-publish', 'POST', {
    ids: [linkOnlyId, imageOnlyId],
    isPublished: false,
  }, admin)
  assert.equal(bulkPub.response.status, 200)
  assert.equal(bulkPub.json.data.updated, 2)

  const imported = await apiRequest<AdminTemplateBulkImportResult>('/admin/templates/bulk-import', 'POST', {
    skipExisting: true,
    items: [
      {
        nameAr: 'محاولة استبدال',
        nameEn: 'Overwrite Attempt',
        slug: 'image-only-template',
        categoryId: 'wedding',
        previewImage: '/templates/noor-01.svg',
      },
      {
        nameAr: 'قالب مستورد',
        nameEn: 'Imported Template',
        slug: 'imported-template',
        categoryId: 'birthday',
        previewImage: '/templates/afterglow-01.svg',
        status: 'coming_soon',
        isPublished: true,
      },
      {
        nameAr: 'سطر غير صالح',
        nameEn: 'Invalid Row',
        slug: 'invalid-row',
        categoryId: 'birthday',
      },
    ],
  }, admin)
  assert.equal(imported.response.status, 200)
  assert.equal(imported.json.data.imported, 1)
  assert.equal(imported.json.data.skipped, 1)
  assert.equal(imported.json.data.failed, 1)

  const stillPreserved = await apiRequest<{ template: AdminTemplateRecord }>(`/admin/templates/${imageOnlyId}`, 'GET', undefined, admin)
  assert.equal(stillPreserved.json.data.template.nameEn, 'Image Only Template')

  const seedFirst = await seedTemplateIfMissing(db, {
    id: 'seed-unique-01',
    nameAr: 'بذرة أولى',
    nameEn: 'First Seed',
    slug: 'first-seed-template',
    categoryId: 'opening',
    descriptionAr: '',
    descriptionEn: '',
    previewImage: '/templates/threshold-01.svg',
    demoUrl: null,
    price: null,
    currency: 'SYP',
    status: 'coming_soon',
    isPublished: true,
    isFeatured: false,
    sortOrder: 90,
    createdAt: '2026-12-24T00:00:00.000Z',
    updatedAt: '2026-12-24T00:00:00.000Z',
  })
  assert.equal(seedFirst, 'imported')
  const seedSecond = await seedTemplateIfMissing(db, {
    id: 'seed-unique-01',
    nameAr: 'تعديل مرفوض',
    nameEn: 'Should Skip',
    slug: 'first-seed-template',
    categoryId: 'opening',
    descriptionAr: '',
    descriptionEn: '',
    previewImage: '/templates/threshold-01.svg',
    demoUrl: null,
    price: null,
    currency: 'SYP',
    status: 'ready',
    isPublished: false,
    isFeatured: true,
    sortOrder: 1,
    createdAt: '2026-12-24T00:00:00.000Z',
    updatedAt: '2026-12-24T00:00:00.000Z',
  })
  assert.equal(seedSecond, 'skipped')
})

function buildMultipartFileBody(filename: string, contentType: string, bytes: Uint8Array) {
  const boundary = '----RiwayaTestBoundary7MA4YWxkTrZu0gW'
  const encoder = new TextEncoder()
  const prefix = encoder.encode(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`)
  const suffix = encoder.encode(`\r\n--${boundary}--\r\n`)
  const body = new Uint8Array(prefix.byteLength + bytes.byteLength + suffix.byteLength)
  body.set(prefix, 0)
  body.set(bytes, prefix.byteLength)
  body.set(suffix, prefix.byteLength + bytes.byteLength)
  return { boundary, body }
}

test('R2 image upload validates file bytes, persists to local R2, and serves via media route', async () => {
  const validUpload = buildMultipartFileBody('preview.png', 'image/png', minimalPngBytes)
  const uploadRes = await runtime.dispatchFetch('http://127.0.0.1:8787/api/v1/admin/templates/upload-image', {
    method: 'POST',
    headers: {
      Origin: origin,
      Cookie: admin.cookie,
      'X-Riwaya-CSRF': admin.csrf,
      'Content-Type': `multipart/form-data; boundary=${validUpload.boundary}`,
    },
    body: validUpload.body,
  })
  assert.equal(uploadRes.status, 201)
  const uploadJson = await uploadRes.json() as Envelope<AdminTemplateUploadResult>
  assert.equal(uploadJson.success, true)
  assert.equal(uploadJson.data.contentType, 'image/png')
  assert.match(uploadJson.data.url, /^\/api\/v1\/media\/templates\/[a-f0-9-]{36}\.png$/)

  const mediaRes = await runtime.dispatchFetch(`http://127.0.0.1:8787${uploadJson.data.url}`)
  assert.equal(mediaRes.status, 200)
  assert.equal(mediaRes.headers.get('content-type'), 'image/png')
  const returnedBytes = new Uint8Array(await mediaRes.arrayBuffer())
  assert.deepEqual(returnedBytes, minimalPngBytes)

  const spoofedUpload = buildMultipartFileBody('fake.png', 'image/png', new TextEncoder().encode('not-a-png'))
  const spoofedRes = await runtime.dispatchFetch('http://127.0.0.1:8787/api/v1/admin/templates/upload-image', {
    method: 'POST',
    headers: {
      Origin: origin,
      Cookie: admin.cookie,
      'X-Riwaya-CSRF': admin.csrf,
      'Content-Type': `multipart/form-data; boundary=${spoofedUpload.boundary}`,
    },
    body: spoofedUpload.body,
  })
  assert.equal(spoofedRes.status, 422)
})

test('deleting a template linked to a customer invitation is blocked while unlinked templates delete cleanly', async () => {
  const customerRow = await db.prepare('SELECT id FROM customers LIMIT 1').first<{ id: string }>()
  assert.ok(customerRow)
  await db
    .prepare("INSERT INTO invitations (id, customer_id, template_id, title, slug, status, created_at, updated_at) VALUES ('inv-linked-1', ?, ?, 'Linked Wedding', 'linked-wedding-1', 'published', ?, ?)")
    .bind(customerRow.id, combinedId, '2026-12-24T00:00:00.000Z', '2026-12-24T00:00:00.000Z')
    .run()

  const blockedDelete = await apiRequest(`/admin/templates/${combinedId}`, 'DELETE', {}, admin)
  assert.equal(blockedDelete.response.status, 409)
  assert.equal(blockedDelete.json.error?.code, 'TEMPLATE_IN_USE')

  const okDelete = await apiRequest<{ deleted: boolean; id: string }>(`/admin/templates/${linkOnlyId}`, 'DELETE', {}, admin)
  assert.equal(okDelete.response.status, 200)
  assert.equal(okDelete.json.data.deleted, true)
  assert.equal((await apiRequest(`/admin/templates/${linkOnlyId}`, 'GET', undefined, admin)).response.status, 404)
})

test('public templates route returns only published templates with category counts and supports featured/category filters', async () => {
  const beforePublish = await apiRequest<PublicTemplatesListResult>('/templates')
  assert.equal(beforePublish.response.status, 200)
  assert.equal(beforePublish.json.success, true)
  assert.equal(beforePublish.json.data.items.some((item) => item.id === imageOnlyId), false)
  assert.equal(beforePublish.json.data.items.some((item) => item.id === combinedId), true)

  const publishRes = await apiRequest<{ template: AdminTemplateRecord }>(`/admin/templates/${imageOnlyId}`, 'PATCH', { isPublished: true }, admin)
  assert.equal(publishRes.response.status, 200)

  const allPublic = await apiRequest<PublicTemplatesListResult>('/templates')
  assert.equal(allPublic.response.status, 200)
  assert.ok(allPublic.json.data.items.length >= 2)
  assert.ok(allPublic.json.data.items.some((item) => item.id === imageOnlyId))
  assert.ok(allPublic.json.data.items.some((item) => item.id === combinedId))
  assert.ok(allPublic.json.data.categories.some((category) => category.id === 'engagement' && category.count >= 1))
  assert.equal('linkedInvitationsCount' in allPublic.json.data.items[0], false)

  const featuredPublic = await apiRequest<PublicTemplatesListResult>('/templates?featured=true')
  assert.equal(featuredPublic.response.status, 200)
  assert.ok(featuredPublic.json.data.items.length >= 1)
  assert.ok(featuredPublic.json.data.items.every((item) => item.isFeatured))

  const categoryPublic = await apiRequest<PublicTemplatesListResult>('/templates?category=engagement')
  assert.equal(categoryPublic.response.status, 200)
  assert.ok(categoryPublic.json.data.items.length >= 1)
  assert.ok(categoryPublic.json.data.items.every((item) => item.categoryId === 'engagement'))

  const hideRes = await apiRequest<{ template: AdminTemplateRecord }>(`/admin/templates/${imageOnlyId}`, 'PATCH', { isPublished: false }, admin)
  assert.equal(hideRes.response.status, 200)

  const afterHide = await apiRequest<PublicTemplatesListResult>('/templates')
  assert.equal(afterHide.response.status, 200)
  assert.equal(afterHide.json.data.items.some((item) => item.id === imageOnlyId), false)
})
