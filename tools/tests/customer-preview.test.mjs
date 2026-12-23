import assert from 'node:assert/strict'
import test from 'node:test'
import { canPreviewCustomerDashboard, previewPreferenceKey } from '../../src/features/auth/preview-policy.ts'
import { createCustomerPreviewChanges, previewCustomerId, previewInvitationIds } from '../../src/features/customer/preview-fixtures.ts'

const user = { id: 'real-user-id', email: 'customer.preview@riwaya.test', role: 'customer', status: 'active' }
const env = { development: true, enabled: true, hostname: '127.0.0.1' }
test('authenticated preview requires local development, opt-in and the active preview customer', () => {
  assert.equal(canPreviewCustomerDashboard(user, env), true)
  for (const patch of [{ development: false }, { enabled: false }, { hostname: 'riwaya.example' }]) assert.equal(canPreviewCustomerDashboard(user, { ...env, ...patch }), false)
  for (const patch of [{ email: 'genuine@customer.test' }, { role: 'admin' }, { status: 'suspended' }, { email: null }]) assert.equal(canPreviewCustomerDashboard({ ...user, ...patch }, env), false)
  assert.notEqual(previewPreferenceKey('first-user'), previewPreferenceKey('second-user'))
})

function database() {
  const event = { title: { ar: 'مناسبة', en: 'Event' }, hostNames: { ar: 'أحبتنا', en: 'Hosts' }, invitationText: { ar: 'شاركونا الفرح', en: 'Join us' }, timeline: [] }
  const base = { event, sections: [{ id: 'rsvp', visible: true }], enabledFeatures: ['rsvp'], dashboard: { names: [] }, theme: {} }
  return { schemaVersion: 2, seedAt: '2026-12-23', applied: {}, versions: {}, customers: { genuine: { customerId: 'genuine' } }, invitations: { 'invitation-01': structuredClone(base), 'central-safha-graduation': structuredClone(base), genuine: { id: 'genuine', ownerCustomerId: 'genuine' } }, guests: {}, rsvps: {}, messages: {}, analytics: {}, notifications: {}, activities: {}, checkins: {}, requests: {}, preferences: {} }
}
test('each invitation contains 150 independent guests, all response states and realistic Arabic messages', () => {
  const db = database(), before = JSON.stringify(db), now = new Date('2026-12-23T12:00:00Z')
  const changes = createCustomerPreviewChanges(db, now)
  assert.equal(JSON.stringify(db), before, 'Existing mock records must remain untouched')
  assert.notEqual(previewCustomerId, user.id)
  const totals = []
  for (const id of previewInvitationIds) {
    const guests = Object.values(changes.guests).filter(g => g.invitationId === id)
    const responses = Object.values(changes.rsvps).filter(r => r.invitationId === id)
    const messages = Object.values(changes.messages).filter(m => m.invitationId === id)
    assert.equal(guests.length, 150)
    assert.equal(new Set(guests.map(g => g.name)).size, 150)
    for (const state of ['attending', 'declined', 'maybe']) assert.ok(responses.some(r => r.response === state))
    assert.ok(guests.length > responses.length, 'Pending invitees exist without submitted responses')
    assert.ok(responses.some(r => r.companions.length))
    assert.equal(messages.length, 36)
    assert.equal(new Set(messages.map(m => m.message)).size, 36)
    assert.ok(messages.every(m => /[\u0600-\u06ff]/u.test(m.message)))
    for (const field of ['isPrivate', 'isFavorite', 'isRead']) { assert.ok(messages.some(m => m[field])); assert.ok(messages.some(m => !m[field])) }
    assert.ok(messages.filter(m => m.isPrivate).every(m => !m.isVisible && !m.isApproved))
    assert.equal(changes.invitations[id].ownerCustomerId, previewCustomerId)
    assert.ok(!['local-preview-wedding', 'local-preview-graduation'].includes(id))
    assert.ok(Object.values(changes.analytics).filter(e => e.invitationId === id).every(e => Date.parse(e.createdAt) <= now.getTime()))
    const notifications = Object.values(changes.notifications).filter(n => n.invitationId === id)
    assert.ok(notifications.some(n => !n.isRead))
    assert.ok(notifications.every(n => n.customerId === previewCustomerId))
    totals.push(responses.filter(r => r.response === 'attending').length)
  }
  assert.notEqual(...totals, 'Invitations have independent attendance statistics')
})
test('preparing preview again preserves all records and edits without duplicate seeding', () => {
  const db = database(), changes = createCustomerPreviewChanges(db)
  for (const [table, records] of Object.entries(changes)) Object.assign(db[table], records)
  const message = Object.values(db.messages)[0]; message.isFavorite = !message.isFavorite
  const before = JSON.stringify(db), repeat = createCustomerPreviewChanges(db)
  assert.ok(Object.values(repeat).every(records => Object.keys(records).length === 0))
  assert.equal(JSON.stringify(db), before)
})
test('a preview namespace conflict fails without replacing another customer invitation', () => {
  const db = database(); db.invitations[previewInvitationIds[0]] = { ownerCustomerId: 'genuine' }
  const before = JSON.stringify(db)
  assert.throws(() => createCustomerPreviewChanges(db), /namespace conflict/)
  assert.equal(JSON.stringify(db), before)
})
