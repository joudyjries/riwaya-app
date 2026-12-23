import assert from 'node:assert/strict'
import test from 'node:test'
import { CURRENCY_REFERENCE, SITE_CURRENCY, convertLegacyMoney, formatMoney, roundMoney, sumMoney } from '../../src/config/currency.ts'
import { migrateAdminCurrencyState, migrateInvitationDraftCurrencyState } from '../../src/lib/currency-migration.ts'

test('documented reference converts USD/SAR to new SYP without rescaling new SYP', () => {
  assert.equal(CURRENCY_REFERENCE.date, '2026-12-21')
  assert.equal(convertLegacyMoney(1, 'USD'), 134.5)
  assert.equal(convertLegacyMoney(149, 'SAR'), 5341.65)
  assert.equal(convertLegacyMoney(99, 'SAR'), 3549.15)
  assert.equal(convertLegacyMoney(100, 'SYP'), 100)
  assert.equal(convertLegacyMoney(0, 'USD'), 0)
  assert.throws(() => convertLegacyMoney(10, 'UNKNOWN'), RangeError)
})

test('conversion rounds half cents accurately and totals reconcile with displayed line items', () => {
  assert.equal(convertLegacyMoney(1.15, 'USD'), 154.68)
  assert.equal(convertLegacyMoney(0.01, 'USD'), 1.35)
  assert.equal(roundMoney(1.005), 1.01)
  assert.equal(sumMoney([0.1, 0.2, 1.35, 154.68]), 156.33)
})

test('both language formats explicitly identify the new currency and preserve fractions', () => {
  assert.equal(SITE_CURRENCY, 'SYP')
  assert.match(formatMoney(5341.65, 'en'), /^5,341\.65 SYP \(new\)$/)
  assert.match(formatMoney(5341.65, 'ar'), /ل\.س جديدة$/)
  assert.match(formatMoney(0, 'en'), /^0 SYP/)
})

test('admin migration converts amounts and fixed coupons while preserving percentages and other records', () => {
  const old = {
    templates: [{ id: 'template-01', price: 149, currency: 'SAR' }, { id: 'custom', name: 'Custom', currency: 'SAR' }],
    customers: [{ id: 'customer-01', currency: 'USD', totalSpend: 348, ordersCount: 2 }],
    orders: [{ id: 'order-01', currency: 'USD', subtotal: 149, addOnsTotal: 20, total: 169, dueAmount: 69 }],
    payments: [{ id: 'payment-01', currency: 'USD', amount: 100 }],
    packages: [{ id: 'full', currency: 'USD', price: 149, guestLimit: 300, addOnPrices: { music: 8 } }],
    coupons: [{ id: 'percent', type: 'percentage', value: 10 }, { id: 'fixed', type: 'fixed', value: 25 }],
    content: { tagline: 'Keep me', plans: [{ id: 'standard', price: '149' }, { id: 'custom', price: '—' }] },
    settings: { defaultCurrency: 'USD', projectName: 'RIWAYA' },
    invitations: [{ id: 'invite-01', features: ['rsvp', 'music_player'] }],
  }
  const snapshot = structuredClone(old)
  const next = migrateAdminCurrencyState(old)
  assert.deepEqual(old, snapshot, 'old persisted data is never modified in place')
  assert.equal(next.templates[0].price, 5341.65)
  assert.equal(next.templates[1].price, undefined)
  assert.equal(next.customers[0].totalSpend, 46806)
  assert.equal(next.customers[0].ordersCount, 2)
  assert.equal(next.orders[0].total, 22730.5)
  assert.equal(next.orders[0].dueAmount, 9280.5)
  assert.equal(next.payments[0].amount, 13450)
  assert.equal(next.orders[0].total - next.payments[0].amount, next.orders[0].dueAmount)
  assert.equal(next.packages[0].addOnPrices.music, 1076)
  assert.equal(next.packages[0].guestLimit, 300)
  assert.deepEqual(next.coupons.map(coupon => coupon.value), [10, 3362.5])
  assert.deepEqual(next.content.plans.map(plan => plan.price), ['5341.65', '—'])
  assert.equal(next.settings.defaultCurrency, 'SYP')
  assert.deepEqual(next.invitations, old.invitations)
  for (const group of ['templates', 'customers', 'orders', 'payments', 'packages']) {
    assert.ok(next[group].every(record => record.currency === 'SYP'))
  }
  assert.deepEqual(migrateAdminCurrencyState(next), next, 'a migrated store cannot be converted twice')
})

test('draft migration reconciles rounded line items and retains the chosen features and details', () => {
  const old = { drafts: [{ id: 'draft-01', currentStep: 4, templateId: 'design-14', eventDetails: { groomName: 'عمر' }, features: { enabled: ['rsvp', 'qr_checkin'] }, pricing: { currency: 'SAR', items: [{ id: 'music_player', amount: 20 }, { id: 'qr_checkin', amount: 50 }], subtotal: 70, total: 70 } }] }
  const next = migrateInvitationDraftCurrencyState(old)
  const draft = next.drafts[0]
  assert.equal(draft.pricing.currency, 'SYP')
  assert.deepEqual(draft.pricing.items.map(item => item.amount), [717, 1792.5])
  assert.equal(draft.pricing.total, 2509.5)
  assert.equal(draft.pricing.total, sumMoney(draft.pricing.items.map(item => item.amount)))
  assert.deepEqual(draft.features, old.drafts[0].features)
  assert.deepEqual(draft.eventDetails, old.drafts[0].eventDetails)
  assert.equal(draft.currentStep, 4)
  assert.equal(old.drafts[0].pricing.total, 70)
  assert.deepEqual(migrateInvitationDraftCurrencyState(next), next)
})

test('new SYP records and incomplete older storage do not get multiplied or lose unrelated settings', () => {
  assert.equal(migrateAdminCurrencyState(undefined), undefined)
  assert.equal(migrateInvitationDraftCurrencyState(null), null)
  const next = migrateAdminCurrencyState({ settings: { projectName: 'Keep' }, payments: [{ amount: 42.5, currency: 'SYP' }] })
  assert.equal(next.payments[0].amount, 42.5)
  assert.equal(next.settings.projectName, 'Keep')
  assert.equal('templates' in next, false)
})
