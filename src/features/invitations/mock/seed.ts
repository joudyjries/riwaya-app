import { centralInvitationSeeds, centralGuestSeeds, type CentralInvitationSeed, type CentralGuestSeed } from '../central-data'
import { createDashboardFixtures } from '@/features/customer/dashboard-fixtures'
import { buildActivity } from '@/features/customer/dashboard-calculations'
import { customerProfileSchema } from '@/types/customer'
import type { InvitationGuestbookMessage } from '@/types/invitation-engine'
import type { MockDatabase, UnifiedGuest, UnifiedInvitation, UnifiedMessage } from './domain'
import type { AdminInvitationRecord, Customer, GuestRecord } from '@/types/admin'

const iso = (value: string | undefined, fallback: string) => value && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : fallback
export function createUnifiedSeed(now = new Date()): MockDatabase {
  const fixtures = createDashboardFixtures(now)
  const seedAt = now.toISOString()
  const db: MockDatabase = { schemaVersion: 2, seedAt, versions: {}, applied: {}, customers: {}, invitations: {}, guests: {}, rsvps: {}, messages: {}, analytics: {}, notifications: {}, activities: {}, checkins: {}, requests: {}, preferences: {} }
  for (const customer of fixtures.customers) db.customers[customer.customerId] = customer
  for (const original of centralInvitationSeeds) {
    const dashboard = fixtures.invitations.find((item) => item.id === original.id)
    const category = original.templateId === 'template-14' ? 'opening' : original.templateId === 'template-15' ? 'conference' : 'special'
    db.invitations[original.id] = { ...original, event: dashboard?.event ?? original.event, lifecycleStatus: dashboard?.status ?? original.lifecycleStatus, maxCompanions: original.id === 'invitation-01' ? 4 : original.maxCompanions, createdAt: new Date(now.getTime() - 30 * 86400000).toISOString(), updatedAt: seedAt, publishedAt: new Date(now.getTime() - 30 * 86400000).toISOString(), dashboard: dashboard ?? { id: original.id, customerId: original.ownerCustomerId, slug: original.slug, templateId: original.templateId, category, hasGuestList: false, names: [{ role: 'host', name: original.event.hostNames }] } }
  }
  for (const invitation of fixtures.invitations) if (!db.invitations[invitation.id]) {
    const original = centralInvitationSeeds.find((item) => item.templateId === invitation.templateId) ?? centralInvitationSeeds[0]
    db.invitations[invitation.id] = { ...original, id: invitation.id, slug: invitation.slug ?? `demo-${invitation.id}`, ownerCustomerId: invitation.customerId, templateId: invitation.templateId, lifecycleStatus: invitation.status, event: invitation.event, dashboard: invitation, createdAt: seedAt, updatedAt: seedAt, viewCount: 0 }
  }
  for (const guest of fixtures.guests) {
    const invitation = db.invitations[guest.invitationId]
    const updatedAt = fixtures.rsvps.filter((rsvp) => rsvp.guestId === guest.id).map((rsvp) => rsvp.at).sort().at(-1) ?? guest.createdAt
    db.guests[guest.id] = { ...guest, updatedAt, registered: invitation.dashboard.hasGuestList, internalNote: '', plusOneAllowed: 4, personalToken: `rwy_demo_${guest.id.replaceAll('-', '_')}`, linkType: invitation.dashboard.hasGuestList ? 'personal' : 'public' }
    if (guest.checkedIn) db.checkins[`checkin-${guest.id}`] = { id: `checkin-${guest.id}`, invitationId: guest.invitationId, guestId: guest.id, createdAt: seedAt }
  }
  for (const rsvp of fixtures.rsvps) {
    const id = `rsvp-${rsvp.guestId}`
    if (!db.rsvps[id] || db.rsvps[id].at < rsvp.at) db.rsvps[id] = { ...rsvp, id, createdAt: fixtures.rsvps.filter((item) => item.guestId === rsvp.guestId).map((item) => item.at).sort()[0], updatedAt: rsvp.at }
  }
  for (const guest of centralGuestSeeds) {
    const at = new Date(now.getTime() - 2 * 86400000).toISOString()
    db.guests[guest.id] = { ...guest, registered: true, internalNote: '', linkType: 'personal', createdAt: at, updatedAt: at }
    if (guest.response !== 'pending') db.rsvps[`rsvp-${guest.id}`] = { id: `rsvp-${guest.id}`, invitationId: guest.invitationId, guestId: guest.id, response: guest.response, companions: guest.companionNames.map((name, index) => ({ id: `${guest.id}-companion-${index}`, name, confirmed: true })), at, createdAt: at, updatedAt: at }
  }
  for (const message of fixtures.messages) db.messages[message.id] = { ...message, source: 'guestbook', isApproved: message.isVisible, updatedAt: message.createdAt, readAt: message.isRead ? seedAt : null, guestId: fixtures.guests.find((guest) => guest.id === message.id.replace('-message-', '-guest-'))?.id }
  for (const item of fixtures.interactions) {
    const invitation = db.invitations[item.invitationId]
    if (item.kind === 'map' && !invitation.enabledFeatures.includes('location_map') || item.kind === 'calendar' && !invitation.enabledFeatures.includes('add_to_calendar')) continue
    db.analytics[item.id] = { id: item.id, invitationId: item.invitationId, type: ({ view: 'invitation_viewed', map: 'map_clicked', share: 'share_clicked', calendar: 'calendar_clicked' } as const)[item.kind], visitorId: item.visitorId, createdAt: new Date(Math.min(Date.parse(item.at), now.getTime())).toISOString() }
  }
  const activities = buildActivity(fixtures.rsvps, fixtures.guests, fixtures.messages)
  for (const [index, activity] of activities.entries()) {
    const rsvp = fixtures.rsvps.find((item) => item.id === activity.id)
    const message = db.messages[activity.id]
    db.activities[activity.id] = { ...activity, guestId: rsvp?.guestId, messageId: message?.id, response: rsvp?.response }
    const invitation = db.invitations[activity.invitationId]
    if (!invitation) continue
    const kind = message ? message.isPrivate ? 'private_message' : 'congratulations' : activity.kind === 'edited' ? 'rsvp_updated' : activity.kind === 'declined' ? 'declined' : 'rsvp_new'
    db.notifications[`notification-${activity.id}`] = { id: `notification-${activity.id}`, customerId: invitation.ownerCustomerId, invitationId: invitation.id, entityId: message?.id ?? rsvp?.guestId, kind, type: message ? 'invitation' : 'rsvp', title: { ar: message ? 'وصلت كلمة جميلة' : 'ردّ جديد على دعوتك', en: message ? 'A kind word has arrived' : 'An invitation response' }, description: { ar: activity.guestName, en: activity.guestNameEn ?? activity.guestName }, href: `/dashboard/invitations/${invitation.id}/${message ? 'guestbook?message=' + message.id : 'rsvp?guest=' + rsvp?.guestId}`, isRead: index >= 3, readAt: index >= 3 ? seedAt : null, createdAt: activity.at, updatedAt: activity.at }
  }
  return db
}

type LegacySnapshot = { invitations?: CentralInvitationSeed[]; guests?: CentralGuestSeed[]; guestbook?: InvitationGuestbookMessage[]; visits?: { invitationId: string; visitorKey?: string; visitedAt: string }[]; checkIns?: { id: string; invitationId: string; guestId: string; checkedInAt: string }[] }
/** Old keys are read once and retained intact. New writes belong only to the v2 repository. */
export function migrateLegacyMock(db: MockDatabase, read: (key: string) => unknown): MockDatabase {
  const stateOf = (key: string) => {
    const raw = read(key)
    if (!raw || typeof raw !== 'object') return {} as Record<string, unknown>
    return ('state' in raw && raw.state && typeof raw.state === 'object' ? raw.state : raw) as Record<string, unknown>
  }
  const runtime = stateOf('riwaya-invitation-runtime') as LegacySnapshot
  if (Array.isArray(runtime.guests)) for (const original of centralGuestSeeds) if (!runtime.guests.some((guest) => guest.id === original.id)) { delete db.guests[original.id]; delete db.rsvps[`rsvp-${original.id}`] }
  for (const invitation of runtime.invitations ?? []) {
    if (!invitation.id || !invitation.event) continue
    const existing = db.invitations[invitation.id]
    db.invitations[invitation.id] = { ...existing, ...invitation, dashboard: existing?.dashboard ?? { id: invitation.id, customerId: invitation.ownerCustomerId, templateId: invitation.templateId, slug: invitation.slug, category: 'special', hasGuestList: false, names: [{ role: 'host', name: invitation.event.hostNames }] }, createdAt: existing?.createdAt ?? db.seedAt, updatedAt: db.seedAt } as UnifiedInvitation
  }
  for (const guest of runtime.guests ?? []) {
    if (!db.invitations[guest.invitationId]) continue
    const existing = db.guests[guest.id]
    const next: UnifiedGuest = { ...existing, id: guest.id, invitationId: guest.invitationId, name: guest.name, email: guest.email ?? '', phone: guest.phone ?? '', message: guest.message ?? '', checkedIn: guest.checkedIn, personalToken: guest.personalToken, registered: true, internalNote: existing?.internalNote ?? '', plusOneAllowed: guest.plusOneAllowed ?? 0, linkType: 'personal', createdAt: existing?.createdAt ?? db.seedAt, updatedAt: db.seedAt }
    db.guests[guest.id] = next
    if (guest.response !== 'pending') db.rsvps[`rsvp-${guest.id}`] = { id: `rsvp-${guest.id}`, invitationId: guest.invitationId, guestId: guest.id, response: guest.response, companions: guest.companionNames.map((name, index) => ({ id: `${guest.id}-companion-${index}`, name, confirmed: true })), at: db.seedAt, createdAt: db.seedAt, updatedAt: db.seedAt }
    if (guest.checkedIn) db.checkins[`checkin-${guest.id}`] = { id: `checkin-${guest.id}`, guestId: guest.id, invitationId: guest.invitationId, createdAt: db.seedAt }
  }
  const customer = stateOf('riwaya-customer-workspace')
  const profile = customerProfileSchema.safeParse(customer.profile)
  if (profile.success) db.customers[profile.data.customerId] = profile.data
  const legacyMessages = [...(runtime.guestbook ?? []), ...(Array.isArray(customer.guestbook) ? customer.guestbook : [])] as (InvitationGuestbookMessage & Partial<UnifiedMessage>)[]
  for (const message of legacyMessages) {
    if (!message.id || !db.invitations[message.invitationId]) continue
    const previous = db.messages[message.id]
    const createdAt = iso(message.createdAt, db.seedAt)
    const isPrivate = Boolean(previous?.isPrivate || message.isPrivate)
    db.messages[message.id] = { ...previous, ...message, source: message.source ?? previous?.source ?? 'guestbook', isRead: message.isRead ?? previous?.isRead ?? false, isFavorite: message.isFavorite ?? previous?.isFavorite ?? false, isArchived: message.isArchived ?? previous?.isArchived ?? false, isPrivate, isVisible: !isPrivate && Boolean(message.isVisible), isApproved: message.isApproved ?? previous?.isApproved ?? message.isVisible, createdAt, updatedAt: iso(message.updatedAt, createdAt), deletedAt: message.isArchived ? db.seedAt : previous?.deletedAt ?? null } as UnifiedMessage
  }
  for (const [index, visit] of (runtime.visits ?? []).entries()) if (db.invitations[visit.invitationId]) db.analytics[`legacy-visit-${index}-${visit.visitedAt}`] = { id: `legacy-visit-${index}-${visit.visitedAt}`, invitationId: visit.invitationId, visitorId: visit.visitorKey, type: 'invitation_viewed', createdAt: iso(visit.visitedAt, db.seedAt) }
  for (const checkin of runtime.checkIns ?? []) if (db.guests[checkin.guestId]?.invitationId === checkin.invitationId) db.checkins[`checkin-${checkin.guestId}`] = { id: `checkin-${checkin.guestId}`, guestId: checkin.guestId, invitationId: checkin.invitationId, createdAt: iso(checkin.checkedInAt, db.seedAt) }
  const admin = stateOf('riwaya-admin-mock-data') as { customers?: Customer[]; invitations?: AdminInvitationRecord[]; guests?: GuestRecord[] }
  for (const person of admin.customers ?? []) if (!db.customers[person.id]) {
    const parsed = customerProfileSchema.safeParse({ customerId: person.id, name: person.name, email: person.email, phone: person.phone, language: 'ar', notifications: { rsvpUpdates: true, orderUpdates: true, paymentUpdates: true, hostingReminders: true } })
    if (parsed.success) db.customers[person.id] = parsed.data
  }
  const invitationMap = new Map<string, string>()
  for (const original of admin.invitations ?? []) {
    let invitation = Object.values(db.invitations).find((item) => item.slug === original.slug && item.ownerCustomerId === original.customerId) ?? Object.values(db.invitations).find((item) => item.ownerCustomerId === original.customerId && item.templateId === original.templateId)
    if (!invitation) {
      const base = Object.values(db.invitations).find((item) => item.templateId === original.templateId)
      if (!base) continue
      invitation = { ...base, id: original.id, slug: original.slug, ownerCustomerId: original.customerId, lifecycleStatus: original.publicationStatus === 'paused' ? 'suspended' : original.publicationStatus, createdAt: iso(original.createdAt, db.seedAt), updatedAt: iso(original.updatedAt, db.seedAt), event: { ...base.event, title: { ar: original.eventTitle ?? original.templateName.ar, en: original.eventTitle ?? original.templateName.en }, date: original.eventDate ?? base.event.date, venue: { ar: original.eventVenue ?? '', en: original.eventVenue ?? '' } }, dashboard: { ...base.dashboard, id: original.id, customerId: original.customerId, slug: original.slug, hasGuestList: true } }
      db.invitations[invitation.id] = invitation
    }
    invitationMap.set(original.id, invitation.id)
    if (original.slug !== invitation.slug) db.invitations[invitation.id] = { ...invitation, aliases: [...new Set([...(invitation.aliases ?? []), original.slug])] }
  }
  for (const original of admin.guests ?? []) {
    const invitationId = invitationMap.get(original.invitationId)
    if (!invitationId) continue
    const existing = Object.values(db.guests).find((guest) => guest.invitationId === invitationId && (guest.id === original.id || original.personalToken && guest.personalToken === original.personalToken || original.email && guest.email.toLowerCase() === original.email.toLowerCase()))
    if (existing) continue
    const at = iso(original.respondedAt, db.seedAt)
    db.guests[original.id] = { id: original.id, invitationId, name: original.name, email: original.email ?? '', phone: original.phone ?? '', message: original.message ?? '', checkedIn: original.checkedIn ?? false, internalNote: '', group: original.group, personalToken: original.personalToken, registered: true, linkType: original.personalToken ? 'personal' : 'manual', plusOneAllowed: original.plusOne ? 1 : 0, createdAt: iso(original.createdAt, db.seedAt), updatedAt: at }
    if (original.response !== 'pending') db.rsvps[`rsvp-${original.id}`] = { id: `rsvp-${original.id}`, invitationId, guestId: original.id, response: original.response, companions: original.plusOne ? [{ id: `${original.id}-companion`, name: '', confirmed: true }] : [], at, createdAt: at, updatedAt: at }
    if (original.checkedIn) db.checkins[`checkin-${original.id}`] = { id: `checkin-${original.id}`, invitationId, guestId: original.id, createdAt: at }
  }
  return db
}
