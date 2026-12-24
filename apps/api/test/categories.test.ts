import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { bootstrapLocalAdmin } from '../src/modules/auth/bootstrap'
import type { D1DatabaseBinding } from '../src/types/env'
import type { AuthResult } from '../../../packages/shared/src/auth'
import type {
  AdminCategoriesListResult,
  AdminCategoryRecord,
  PublicCategoriesListResult,
} from '../../../packages/shared/src/categories'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

let runtime: Miniflare
let db: D1DatabaseBinding & { exec: (sql: string) => Promise<unknown> }

const origin = 'http://127.0.0.1:5160'
const adminPassword = 'Isolated categories admin passphrase 2026'

interface BrowserSession {
  cookie: string
  csrf: string
}

const admin: BrowserSession = { cookie: '', csrf: '' }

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
  endpoint: string,
  method = 'GET',
  body?: unknown,
  session?: BrowserSession,
) {
  const publicFlow = endpoint === '/auth/login'
  const headers: Record<string, string> = {
    Origin: origin,
    'Content-Type': 'application/json',
    'X-Riwaya-CSRF': publicFlow ? '1' : session?.csrf || '1',
  }
  if (session?.cookie) headers.Cookie = session.cookie
  const response = await runtime.dispatchFetch(`http://127.0.0.1:8787/api/v1${endpoint}`, {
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
      d1Databases: { DB: 'isolated-categories-tests' },
      r2Buckets: { MEDIA_BUCKET: 'isolated-categories-media' },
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
  await bootstrapLocalAdmin(db, 'Categories Admin', 'cat-admin@example.test', adminPassword)

  const loginRes = await apiRequest<AuthResult>('/auth/login', 'POST', { identifier: 'cat-admin@example.test', password: adminPassword, remember: false }, admin)
  assert.equal(loginRes.response.status, 200)
})

after(async () => {
  await runtime?.dispose()
})

test('public categories route serves visible categories and admin can create, hide, protect linked, and delete categories', async () => {
  assert.equal((await apiRequest('/admin/categories')).response.status, 401)

  const publicRes = await apiRequest<PublicCategoriesListResult>('/categories')
  assert.equal(publicRes.response.status, 200)
  assert.equal(publicRes.json.data.items.length, 8)
  assert.equal(publicRes.json.data.items[0].id, 'wedding')

  const createRes = await apiRequest<{ category: AdminCategoryRecord }>('/admin/categories', 'POST', {
    slug: 'henna',
    nameAr: 'ليلة حناء',
    nameEn: 'Henna Night',
    descriptionAr: 'سهرة تراثية قبل الزفاف.',
    descriptionEn: 'Traditional celebration before the wedding.',
    sortOrder: 9,
    isVisible: true,
  }, admin)
  assert.equal(createRes.response.status, 201)
  assert.equal(createRes.json.data.category.id, 'henna')

  const duplicateRes = await apiRequest('/admin/categories', 'POST', {
    slug: 'henna',
    nameAr: 'مكرر',
    nameEn: 'Duplicate',
  }, admin)
  assert.equal(duplicateRes.response.status, 409)
  assert.equal(duplicateRes.json.error?.code, 'CATEGORY_EXISTS')

  const hideRes = await apiRequest<{ category: AdminCategoryRecord }>('/admin/categories/henna', 'PATCH', {
    isVisible: false,
  }, admin)
  assert.equal(hideRes.response.status, 200)
  assert.equal(hideRes.json.data.category.isVisible, false)

  const publicAfterHide = await apiRequest<PublicCategoriesListResult>('/categories')
  assert.equal(publicAfterHide.json.data.items.some((item) => item.id === 'henna'), false)

  const adminList = await apiRequest<AdminCategoriesListResult>('/admin/categories?visible=false', 'GET', undefined, admin)
  assert.equal(adminList.response.status, 200)
  assert.equal(adminList.json.data.items.length, 1)
  assert.equal(adminList.json.data.summary.total, 9)
  assert.equal(adminList.json.data.summary.hidden, 1)

  const linkTemplateRes = await apiRequest('/admin/templates', 'POST', {
    nameAr: 'قالب مرتبط',
    nameEn: 'Linked Template',
    slug: 'linked-cat-template',
    categoryId: 'wedding',
    demoUrl: '/invite/noor-wedding',
    isPublished: true,
  }, admin)
  assert.equal(linkTemplateRes.response.status, 201)

  const blockedDelete = await apiRequest('/admin/categories/wedding', 'DELETE', {}, admin)
  assert.equal(blockedDelete.response.status, 409)
  assert.equal(blockedDelete.json.error?.code, 'CATEGORY_IN_USE')

  const deleteUnused = await apiRequest<{ deleted: boolean; id: string }>('/admin/categories/henna', 'DELETE', {}, admin)
  assert.equal(deleteUnused.response.status, 200)
  assert.equal(deleteUnused.json.data.deleted, true)
})
