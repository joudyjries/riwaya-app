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
  AdminOrderRecord,
  AdminOrdersListResult,
  PublicOrderCreateResult,
} from '../../../packages/shared/src/orders'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

let runtime: Miniflare
let db: D1DatabaseBinding & { exec: (sql: string) => Promise<unknown> }

const origin = 'http://127.0.0.1:5160'
const adminPassword = 'Isolated orders admin passphrase 2026'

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
  const publicFlow = ['/auth/login', '/orders'].includes(endpoint)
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
      d1Databases: { DB: 'isolated-orders-tests' },
      r2Buckets: { MEDIA_BUCKET: 'isolated-orders-media' },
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
  await runMigration(path.resolve(repoRoot, 'database/migrations/0003_invitation_orders.sql'))
  await runMigration(path.resolve(repoRoot, 'database/migrations/0004_orders_customer_link.sql'))
  await bootstrapLocalAdmin(db, 'Orders Admin', 'orders-admin@example.test', adminPassword)

  const loginRes = await apiRequest<AuthResult>('/auth/login', 'POST', { identifier: 'orders-admin@example.test', password: adminPassword, remember: false }, admin)
  assert.equal(loginRes.response.status, 200)
})

after(async () => {
  await runtime?.dispose()
})

let createdOrderId = ''

test('public visitor can submit an invitation order and admin can list, inspect, update, and delete it', async () => {
  assert.equal((await apiRequest('/admin/orders')).response.status, 401)

  const submitRes = await apiRequest<{ order: PublicOrderCreateResult }>('/orders', 'POST', {
    draftId: 'draft-test-01',
    templateId: 'design-14',
    templateNameAr: 'بوابة الزمرد',
    templateNameEn: 'Emerald Gate',
    occasionId: 'wedding',
    packageId: 'signature',
    packageNameAr: 'الباقة الفاخرة',
    packageNameEn: 'Signature',
    contact: {
      fullName: 'ليان الأحمد',
      email: 'layan@example.test',
      phone: '+963947754167',
    },
    eventDetails: {
      hostNames: 'زيد وشام',
      groomName: 'زيد',
      brideName: 'شام',
      title: 'دعوة زفاف',
      date: '2027-05-21',
      time: '20:00',
      venue: 'قاعة الياسمين',
      address: 'دمشق',
      mapUrl: 'https://maps.google.com/?q=Damascus',
      invitationText: 'يسعدنا دعوتكم لحضور حفل زفافنا ومشاركتنا الفرحة.',
      guestNotes: 'يرجى تأكيد الحضور قبل أسبوع.',
      timeline: [{ id: 'tl-1', time: '20:30', title: 'الاستقبال', description: 'استقبال الضيوف' }],
    },
    theme: {
      colorId: 'plum',
      fontId: 'naskh',
      language: 'ar',
      openingEffect: 'page',
      customTexts: { openingLabel: 'افتح الدعوة', rsvpLabel: 'تأكيد الحضور', footerNote: '' },
    },
    sections: [{ id: 'hero', labelKey: 'hero', visible: true, order: 0 }],
    features: ['rsvp', 'countdown'],
    media: [{ id: 'm-1', kind: 'image', name: 'couple.jpg', mimeType: 'image/jpeg', size: 12000, url: 'blob:http://127.0.0.1:5160/temp' }],
    pricing: {
      currency: 'SYP',
      items: [{ id: 'package-signature', label: { ar: 'الباقة الفاخرة', en: 'Signature' }, amount: 150000 }],
      subtotal: 150000,
      total: 150000,
    },
    orderNotes: 'ملاحظة تجريبية للطلب',
  })

  assert.equal(submitRes.response.status, 201)
  assert.equal(submitRes.json.success, true)
  createdOrderId = submitRes.json.data.order.id
  const createdCustomerId = submitRes.json.data.order.customerId
  assert.ok(createdCustomerId)
  assert.match(submitRes.json.data.order.orderNumber, /^RW-\d{8}-[A-F0-9]{6}$/)
  assert.equal(submitRes.json.data.order.status, 'pending_review')

  const customersRes = await apiRequest<{ customers: Array<{ user: { customerId: string; displayName: string; email: string | null; phone: string | null; status: string } }> }>('/admin/customers', 'GET', undefined, admin)
  assert.equal(customersRes.response.status, 200)
  const syncedCustomer = customersRes.json.data.customers.find((entry) => entry.user.customerId === createdCustomerId)
  assert.ok(syncedCustomer)
  assert.equal(syncedCustomer.user.displayName, 'ليان الأحمد')
  assert.equal(syncedCustomer.user.email, 'layan@example.test')
  assert.equal(syncedCustomer.user.phone, '+963947754167')
  assert.equal(syncedCustomer.user.status, 'pending_activation')

  const activationRes = await apiRequest<{ link: string }>(`/admin/customers/${createdCustomerId}/activation-link`, 'POST', {}, admin)
  assert.equal(activationRes.response.status, 200)
  assert.match(activationRes.json.data.link, /\/activate-account#token=[a-f0-9]{64}$/)

  const repeatOrderRes = await apiRequest<{ order: PublicOrderCreateResult }>('/orders', 'POST', {
    templateId: 'design-14',
    templateNameAr: 'بوابة الزمرد',
    templateNameEn: 'Emerald Gate',
    occasionId: 'wedding',
    packageId: 'signature',
    packageNameAr: 'الباقة الفاخرة',
    packageNameEn: 'Signature',
    contact: {
      fullName: 'ليان الأحمد',
      email: 'layan@example.test',
      phone: '0947754167',
    },
    eventDetails: {
      hostNames: 'زيد وشام',
      title: 'دعوة زفاف ثانية',
      date: '2027-06-10',
      time: '19:00',
      venue: 'قاعة الشام',
      address: 'دمشق',
      mapUrl: '',
      invitationText: 'يسعدنا حضوركم جميعاً ومشاركتنا هذه اللحظة الجميلة.',
      guestNotes: '',
      timeline: [],
    },
    theme: {
      colorId: 'plum',
      fontId: 'naskh',
      language: 'ar',
      openingEffect: 'page',
      customTexts: { openingLabel: '', rsvpLabel: '', footerNote: '' },
    },
    sections: [],
    features: ['rsvp'],
    media: [],
    pricing: { currency: 'SYP', items: [], subtotal: 100000, total: 100000 },
    orderNotes: '',
  })
  assert.equal(repeatOrderRes.response.status, 201)
  assert.equal(repeatOrderRes.json.data.order.customerId, createdCustomerId)

  const listRes = await apiRequest<AdminOrdersListResult>('/admin/orders?search=زيد', 'GET', undefined, admin)
  assert.equal(listRes.response.status, 200)
  assert.equal(listRes.json.data.total, 2)
  assert.equal(listRes.json.data.summary.pendingReview, 2)
  assert.ok(listRes.json.data.items.some((item) => item.id === createdOrderId && item.media[0]?.url === ''))

  const detailRes = await apiRequest<{ order: AdminOrderRecord }>(`/admin/orders/${createdOrderId}`, 'GET', undefined, admin)
  assert.equal(detailRes.response.status, 200)
  assert.equal(detailRes.json.data.order.eventDetails.venue, 'قاعة الياسمين')
  assert.equal(detailRes.json.data.order.statusHistory.length, 1)

  const patchRes = await apiRequest<{ order: AdminOrderRecord }>(`/admin/orders/${createdOrderId}`, 'PATCH', {
    status: 'in_progress',
    paymentStatus: 'paid',
    adminNotes: 'تم التواصل وتأكيد التفاصيل.',
    statusNote: 'بدأ التصميم.',
  }, admin)
  assert.equal(patchRes.response.status, 200)
  assert.equal(patchRes.json.data.order.status, 'in_progress')
  assert.equal(patchRes.json.data.order.paymentStatus, 'paid')
  assert.equal(patchRes.json.data.order.dueAmount, 0)
  assert.equal(patchRes.json.data.order.statusHistory.length, 2)

  const deleteRes = await apiRequest<{ deleted: boolean; id: string }>(`/admin/orders/${createdOrderId}`, 'DELETE', {}, admin)
  assert.equal(deleteRes.response.status, 200)
  assert.equal(deleteRes.json.data.deleted, true)
  assert.equal((await apiRequest(`/admin/orders/${createdOrderId}`, 'GET', undefined, admin)).response.status, 404)
})
