import assert from 'node:assert/strict'
import test from 'node:test'
import { createDashboardFixtures } from '../../src/features/customer/dashboard-fixtures.ts'
import { buildActivity, canShareInvitation, daysToEvent, resolveResponses, summarizeAnalytics, summarizeAttendance } from '../../src/features/customer/dashboard-calculations.ts'
import { parseGuestCsv } from '../../src/features/customer/guest-csv.ts'
import { dashboardDate, dashboardNumber, dashboardRelative, dashboardTime, formatDashboardMoney, westernDigits } from '../../src/features/customer/dashboard-format.ts'

test('customer numbers and prices always use Western digits without changing the amount or currency', () => {
  assert.equal(dashboardNumber(123456.78), '123,456.78')
  assert.equal(dashboardNumber(0.6, { style: 'percent' }), '60%')
  assert.equal(dashboardNumber(135, { numberingSystem: 'arab' }), '135')
  assert.equal(dashboardNumber(0), '0')
  assert.equal(formatDashboardMoney(12345.5, 'ar'), '12,345.5 ل.س جديدة')
  assert.equal(formatDashboardMoney(12345.5, 'en'), '12,345.5 SYP (new)')
  assert.equal(westernDigits('آخر ٧ أيام · ۴۵ مرافقاً'), 'آخر 7 أيام · 45 مرافقاً')
})

test('customer dates and relative times retain Arabic copy with Western digits and Damascus time', () => {
  const instant = '2026-12-23T21:15:00Z'
  const arabicDate = dashboardDate(instant, 'ar')
  assert.match(arabicDate, /24/)
  assert.match(arabicDate, /2026/)
  assert.match(arabicDate, /[\u0621-\u064a]/u)
  assert.match(dashboardTime('19:30', 'ar'), /30/)
  const relative = dashboardRelative('2026-12-23T11:39:00Z', 'ar', Date.parse('2026-12-23T12:00:00Z'))
  assert.match(relative, /21/)
  for (const value of [arabicDate, relative, dashboardTime('19:30', 'ar'), dashboardDate('2026-12-23', 'ar', { numberingSystem: 'arab' })]) assert.doesNotMatch(value, /[\u0660-\u0669\u06f0-\u06f9]/u)
})

const now = new Date('2026-12-22T09:30:00Z')
const fixtures = createDashboardFixtures(now)

test('relative fixtures are deterministic, scoped to customers, and cover single/multiple/empty accounts', () => {
  assert.deepEqual(fixtures, createDashboardFixtures(now))
  assert.equal(fixtures.invitations.filter((item) => item.customerId === 'customer-02').length, 1)
  assert.equal(fixtures.invitations.filter((item) => item.customerId === 'customer-empty').length, 0)
  assert.ok(fixtures.invitations.filter((item) => item.customerId === 'customer-01').length > 1)
  assert.equal(daysToEvent(fixtures.invitations[0].event.date, now), 24)
  assert.ok(fixtures.invitations.some((item) => daysToEvent(item.event.date, now) < 0))
  assert.ok(fixtures.invitations.some((item) => item.category === 'graduation'))
  assert.ok(fixtures.invitations.some((invitation) => !fixtures.rsvps.some((response) => response.invitationId === invitation.id)))
  assert.ok(fixtures.rsvps.every((response) => Date.parse(response.at) <= now.getTime()))
  assert.ok(fixtures.messages.every((message) => Date.parse(message.createdAt) <= now.getTime()))
})

test('only the most recent RSVP counts, confirmed companions are distinct from check-ins', () => {
  const guests = [{ id: 'guest-1', invitationId: 'inv-1', checkedIn: true }, { id: 'guest-2', invitationId: 'inv-1', checkedIn: false }, { id: 'guest-3', invitationId: 'inv-1', checkedIn: false }, { id: 'guest-4', invitationId: 'inv-1', checkedIn: false }]
  const rsvps = [
    { guestId: 'guest-1', invitationId: 'inv-1', response: 'declined', at: '2026-12-20', companions: [] },
    { guestId: 'guest-1', invitationId: 'inv-1', response: 'attending', at: '2026-12-21', companions: [{ confirmed: true }, { confirmed: true }, { confirmed: false }] },
    { guestId: 'guest-2', invitationId: 'inv-1', response: 'declined', at: '2026-12-21', companions: [{ confirmed: true }] },
    { guestId: 'guest-3', invitationId: 'inv-1', response: 'maybe', at: '2026-12-21', companions: [{ confirmed: true }] },
    { guestId: 'guest-1', invitationId: 'foreign-invitation', response: 'declined', at: '2026-12-25', companions: [] },
  ]
  const responses = resolveResponses(guests, [...rsvps].reverse())
  const summary = summarizeAttendance(responses, true)
  assert.deepEqual(summary, { total: 4, attending: 1, declined: 1, maybe: 1, pending: 1, companions: 2, expected: 3, checkedIn: 1, denominator: 4, hasGuestList: true })
  const publicSummary = summarizeAttendance(responses, false)
  assert.equal(publicSummary.pending, 0)
  assert.equal(publicSummary.denominator, 3)
})

test('each invitation overview reconciles with the same detail records, daily responses count final replies once', () => {
  for (const invitation of fixtures.invitations) {
    const guests = fixtures.guests.filter((guest) => guest.invitationId === invitation.id)
    const rsvps = fixtures.rsvps.filter((rsvp) => rsvp.invitationId === invitation.id)
    const responses = resolveResponses(guests, rsvps)
    const attendance = summarizeAttendance(responses, invitation.hasGuestList)
    assert.equal(attendance.expected, responses.filter((guest) => guest.response === 'attending').reduce((total, guest) => total + 1 + guest.companions.filter((companion) => companion.confirmed).length, 0))
    const interactions = fixtures.interactions.filter((item) => item.invitationId === invitation.id)
    const analytics = summarizeAnalytics(interactions, responses, now)
    const views = interactions.filter((item) => item.kind === 'view')
    assert.equal(analytics.visits, views.length)
    assert.equal(analytics.estimatedUnique, new Set(views.map((view) => view.visitorId)).size)
    assert.ok(analytics.estimatedUnique <= analytics.visits)
    assert.equal(analytics.hours.reduce((sum, hour) => sum + hour.views, 0), analytics.visits)
    assert.equal(analytics.daily.reduce((sum, day) => sum + day.views, 0), analytics.visits)
    assert.equal(analytics.lastSevenDays, analytics.daily.slice(-7).reduce((sum, day) => sum + day.views, 0))
    assert.equal(analytics.daily.reduce((sum, day) => sum + day.responses, 0), attendance.attending + attendance.declined + attendance.maybe)
    assert.ok(buildActivity(rsvps, guests, fixtures.messages.filter((message) => message.invitationId === invitation.id)).every((activity) => activity.invitationId === invitation.id))
  }
})

test('sharing respects every lifecycle state, missing slugs, and expired hosting', () => {
  for (const status of ['draft', 'scheduled', 'suspended', 'expired', 'archived']) assert.equal(canShareInvitation({ status, slug: 'example' }, now), false)
  for (const status of ['published', 'memory_mode']) assert.equal(canShareInvitation({ status, slug: 'example' }, now), true)
  assert.equal(canShareInvitation({ status: 'published' }, now), false)
  assert.equal(canShareInvitation({ status: 'published', slug: 'example', expiresAt: '2026-12-01T00:00:00Z' }, now), false)
  assert.equal(daysToEvent('2026-12-23', new Date('2026-12-22T22:15:00Z')), 0, 'event calendar days use Damascus, not UTC midnight')
})

test('CSV import supports Arabic, BOM, quoted names, escaped quotes, CRLF and duplicate suppression', () => {
  assert.deepEqual(parseGuestCsv('\uFEFFname,email,phone\r\n"نور, حداد",nour@example.com,+9631\r\n"نور, حداد",nour@example.com,+9631\r\n"أحمد ""أبو عمر""",,+9632\r\n'), [{ name: 'نور, حداد', email: 'nour@example.com', phone: '+9631' }, { name: 'أحمد "أبو عمر"', email: '', phone: '+9632' }])
  assert.throws(() => parseGuestCsv('email,phone\na@example.com,+963'), /missingNameColumn/)
  assert.throws(() => parseGuestCsv('name\n"Unclosed'), /invalidCsv/)
})
