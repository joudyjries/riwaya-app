import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateCapacity, filterGuestResponses, normalizeArabicSearch, eventDateKey } from '../../src/features/customer/customer-domain.ts'
import { applyMockOperation } from '../../src/features/invitations/mock/operations.ts'
import { csvCell, createGuestCsv, defaultGuestExportColumns } from '../../src/features/customer/exports/guest-export.ts'
import { createCalendarFile, invitationPublicUrl } from '../../src/features/customer/exports/invitation-actions.ts'
import { parseGuestCsv } from '../../src/features/customer/guest-csv.ts'

const guest = (patch = {}) => ({ id: 'guest-1', invitationId: 'inv-1', name: 'أَحْمَد الخالد', email: '', phone: '+963 ٩٤٧ ٧٥٤ ١٦٧', message: 'حساسية غذائية', internalNote: 'Do not publish', registered: true, checkedIn: false, createdAt: '2026-12-20T09:00:00Z', respondedAt: '2026-12-21T11:00:00Z', response: 'attending', companions: [{ id: 'c1', name: 'إِياد', confirmed: true }, { id: 'c2', name: 'لُمى', confirmed: true }], ...patch })

test('Arabic search normalizes diacritics, Alef, tatweel, whitespace and both numeral sets', () => {
  assert.equal(normalizeArabicSearch('  إِبْرَاهِيم  آحـمد  ٠١٢ ۳۴۵ '), 'ابراهيم احمد 012 345')
  const guests = [guest(), guest({ id: 'guest-2', phone: '', message: '', name: 'نور', response: 'declined', companions: [] })]
  for (const search of ['احمد', 'اياد', 'لمى', '947', 'غذائية']) assert.equal(filterGuestResponses(guests, { search }).length, 1)
  assert.equal(filterGuestResponses(guests, { search: 'Do not publish' }).length, 0, 'internal notes are not guest-submitted search content')
  assert.equal(filterGuestResponses(guests, { status: 'attending', companions: true, message: true }).length, 0)
  assert.equal(filterGuestResponses([guest({ congratulations: 'مبارك', checkedIn: true })], { message: true, checkedIn: true }).length, 1)
})

test('capacity separates confirmed people, optional reserve, overflow and whole-table rounding', () => {
  assert.deepEqual(calculateCapacity(227, 230, 10, 5), { expected: 227, reserve: 5, requiredTables: 23, tablesWithReserve: 24, available: 3, exceeds: 0, reserveExceeds: 2, utilization: 227 / 230 * 100 })
  assert.equal(calculateCapacity(227, 200, 10).exceeds, 27)
  assert.equal(calculateCapacity(0, 0, 10).requiredTables, 0)
  assert.equal(calculateCapacity(0, 0, null).utilization, null)
  assert.equal(calculateCapacity(4, null, null).available, null)
  for (const values of [[-1, 200, 10], [4, -1, 10], [4, 200, 0], [4, 200, 2.5], [4, 200, 10, -1]]) assert.throws(() => calculateCapacity(...values), /invalidCapacity/)
})

test('distinct tab operations converge independent of delivery order and duplicate broadcasts', () => {
  const empty = { schemaVersion: 2, seedAt: '2026-12-20', versions: {}, applied: {}, customers: {}, invitations: {}, guests: {}, rsvps: {}, messages: {}, analytics: {}, activities: {}, notifications: {}, checkins: {}, preferences: {}, requests: {} }
  const first = { id: 'a', at: '2026-12-22T10:00:00Z', changes: { guests: { one: { id: 'one', name: 'أحمد' } }, rsvps: { first: { id: 'first', response: 'attending' } } } }
  const second = { id: 'b', at: '2026-12-22T10:00:00Z', changes: { guests: { two: { id: 'two', name: 'أحمد' } } } }
  const update = { id: 'c', at: '2026-12-22T10:01:00Z', changes: { rsvps: { first: { id: 'first', response: 'declined' } } } }
  const a = [first, second, update, first].reduce(applyMockOperation, empty)
  const b = [update, second, first, second].reduce(applyMockOperation, empty)
  assert.deepEqual(a.guests, b.guests)
  assert.deepEqual(a.rsvps, b.rsvps)
  assert.equal(Object.keys(a.guests).length, 2, 'identical names are not identifiers')
  assert.equal(a.rsvps.first.response, 'declined')
  assert.equal(Object.keys(empty.guests).length, 0, 'base snapshots stay immutable')
  assert.equal(applyMockOperation(a, first), a)
})

test('CSV is Arabic Excel-compatible, safe against formulas, scoped, and private-by-default', () => {
  const rows = [guest({ name: '=HYPERLINK("bad")', phone: '+00963,001' }), guest({ id: 'deleted', deletedAt: '2026-12-22' }), guest({ id: 'foreign', invitationId: 'inv-2' })]
  const messages = [{ id: 'private', invitationId: 'inv-1', guestId: 'guest-1', isPrivate: true, message: 'PRIVATE' }, { id: 'public', invitationId: 'inv-1', guestId: 'guest-1', isPrivate: false, message: 'ألف مبارك،\nيا صديقي "العزيز"' }]
  const csv = createGuestCsv(rows, [...defaultGuestExportColumns, 'congratulations'], 'ar', { invitationId: 'inv-1', messages })
  assert.equal(csv.charCodeAt(0), 0xFEFF)
  assert.ok(csv.includes('اسم الضيف'))
  assert.ok(csv.includes('"\'=HYPERLINK(""bad"")"'))
  assert.ok(csv.includes('"\'+00963,001"'))
  assert.ok(csv.includes('"ألف مبارك،\nيا صديقي ""العزيز"""'))
  assert.ok(!csv.includes('PRIVATE'))
  assert.ok(!csv.includes('Do not publish'))
  assert.ok(!csv.includes('foreign'))
  const explicit = createGuestCsv([rows[0]], ['internal', 'congratulations'], 'en', { invitationId: 'inv-1', messages, includePrivate: true })
  assert.ok(explicit.includes('PRIVATE'))
  assert.ok(explicit.includes('Do not publish'))
  for (const value of ['=1+1', ' +2', '\t@SUM(A1)', '\r-12', '\u0001=1']) assert.ok(csvCell(value).startsWith('"\''))
})

test('CSV import retains distinct people with the same name and no contact identifier', () => {
  assert.equal(parseGuestCsv('name,email,phone\nأحمد,,\nأحمد,,').length, 2)
  assert.equal(parseGuestCsv('name,email,phone\nأحمد,,09471\nأحمد,,09472').length, 2)
  assert.equal(parseGuestCsv('name,email,phone\nأحمد,a@example.com,09471\nأحمد,a@example.com,09471').length, 1)
})

test('calendar uses UTC timestamps for Damascus, escapes text, folds UTF-8 lines and has a stable UID', () => {
  const event = { date: '2027-06-18', time: '20:00', title: { ar: 'عرس، سارة; وأحمد', en: 'Sarah & Ahmad' }, venue: { ar: 'قاعة\nالياسمين', en: 'Jasmine Hall' }, address: { ar: 'دمشق', en: 'Damascus' }, invitationText: { ar: 'رسالة جميلة '.repeat(30), en: 'Join us' } }
  const text = createCalendarFile('inv-1', event, 'ar', new Date('2026-12-22T10:00:00Z'))
  assert.ok(text.includes('DTSTART:20270618T170000Z'))
  assert.ok(text.includes('DTEND:20270618T190000Z'))
  assert.ok(text.includes('UID:inv-1@riwaya'))
  assert.ok(text.includes('عرس، سارة\\; وأحمد'))
  assert.ok(text.includes('قاعة\\nالياسمين'))
  for (const line of text.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75)
  assert.equal(eventDateKey('2026-12-22T22:30:00Z'), '2026-12-23')
})

test('public URLs prevent external sharing of local and placeholder addresses', () => {
  for (const origin of ['http://localhost:5173', 'http://127.0.0.1:4178', 'https://riwaya.example', 'https://app.localhost', 'https://example.com', 'https://192.168.1.50', 'https://172.16.0.2']) assert.equal(invitationPublicUrl('noor', undefined, origin).shareable, false, origin)
  const real = invitationPublicUrl('noor', 'my-token', 'https://invites.riwaya.com')
  assert.equal(real.url, 'https://invites.riwaya.com/invite/noor/g/my-token')
  assert.equal(real.local, false)
  assert.equal(real.shareable, true)
})
