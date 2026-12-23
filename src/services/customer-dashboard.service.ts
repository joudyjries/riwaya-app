import { createId } from '@/lib/id'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { useCustomerDashboardStore } from '@/stores/customer-dashboard.store'
import { canShareInvitation, summarizeAttendance } from '@/features/customer/dashboard-calculations'
import { eventDateKey, calculateCapacity } from '@/features/customer/customer-domain'
import type { CustomerEvent, CustomerWorkspaceData, DashboardGuest, GuestMessage, GuestResponse, InvitationAnalytics } from '@/features/customer/dashboard-types'
import { capacitySchema, type AnalyticsEvent, type CapacitySettings, type MockChanges, type ModificationRequest, type Notification, type UnifiedGuest, type UnifiedInvitation } from '@/features/invitations/mock/domain'
import { assertOwnedInvitation, saveUnifiedGuest } from './mock-interactions.service'

export function projectCustomerInvitation(invitation: UnifiedInvitation): CustomerEvent {
  return { ...invitation.dashboard, id: invitation.id, customerId: invitation.ownerCustomerId, templateId: invitation.templateId, slug: invitation.slug, event: invitation.event, status: invitation.lifecycleStatus === 'published' && invitation.expiresAt && Date.parse(invitation.expiresAt) < Date.now() ? 'expired' : invitation.lifecycleStatus, expiresAt: invitation.expiresAt, enabledFeatures: invitation.enabledFeatures, allowGuestbook: invitation.allowGuestbook, guestbookRequiresApproval: invitation.guestbookRequiresApproval, maxCompanions: invitation.maxCompanions, publishedAt: invitation.publishedAt }
}
export function getCustomerCatalog(customerId: string) {
  const db = useInvitationDataStore.getState().data
  return { customer: db.customers[customerId], invitations: Object.values(db.invitations).filter((invitation) => invitation.ownerCustomerId === customerId).map(projectCustomerInvitation) }
}
function joinedGuests(invitationId: string): GuestResponse[] {
  const db = useInvitationDataStore.getState().data
  return Object.values(db.guests).filter((guest) => guest.invitationId === invitationId && (guest.registered || Boolean(db.rsvps[`rsvp-${guest.id}`]))).map((guest) => {
    const rsvp = db.rsvps[`rsvp-${guest.id}`]
    const messages = Object.values(db.messages).filter((message) => message.guestId === guest.id && !message.deletedAt)
    return { ...guest, response: rsvp && !rsvp.deletedAt ? rsvp.response : 'pending', responseDeletedAt: rsvp?.deletedAt, companions: rsvp && !rsvp.deletedAt ? rsvp.companions : [], respondedAt: rsvp && rsvp.response !== 'pending' && !rsvp.deletedAt ? rsvp.updatedAt : undefined, responseCreatedAt: rsvp?.createdAt, checkedIn: Object.values(db.checkins).some((entry) => entry.guestId === guest.id && !entry.deletedAt), history: Object.values(db.activities).filter((entry) => entry.guestId === guest.id && entry.response).sort((a, b) => b.at.localeCompare(a.at)).map((entry) => ({ id: entry.id, at: entry.at, response: entry.response!, companions: entry.companions })), congratulations: messages.map((message) => message.message).join('\n') }
  })
}
export interface AnalyticsRange { preset: 'today' | '7' | '30' | 'all' | 'custom'; from?: string; to?: string }
export function resolveAnalyticsRange(range: AnalyticsRange, publishedAt?: string, now = new Date()) {
  const today = eventDateKey(now)
  let from = range.preset === 'custom' ? range.from ?? today : range.preset === 'all' ? eventDateKey(publishedAt ?? now) : new Date(Date.parse(`${today}T12:00:00Z`) - (range.preset === 'today' ? 0 : range.preset === '7' ? 6 : 29) * 86400000).toISOString().slice(0, 10)
  const to = range.preset === 'custom' ? range.to ?? today : today
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || !Number.isFinite(Date.parse(from)) || !Number.isFinite(Date.parse(to)) || from > to) throw new Error('invalidRange')
  if (from > today && range.preset === 'all') from = today
  return { from, to, start: Date.parse(`${from}T00:00:00+03:00`), end: Date.parse(`${to}T23:59:59.999+03:00`) }
}
function analyticsFor(invitation: UnifiedInvitation, guests: GuestResponse[], messages: GuestMessage[], range: AnalyticsRange): InvitationAnalytics {
  const db = useInvitationDataStore.getState().data
  const { from, to, start, end } = resolveAnalyticsRange(range, invitation.publishedAt)
  const within = (value: string) => Date.parse(value) >= start && Date.parse(value) <= end
  const events = Object.values(db.analytics).filter((event) => event.invitationId === invitation.id && within(event.createdAt))
  const views = events.filter((event) => event.type === 'invitation_viewed')
  const filteredGuests = guests.filter((guest) => guest.respondedAt && within(guest.respondedAt))
  const count = (type: AnalyticsEvent['type']) => events.filter((event) => event.type === type).length
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, views: 0 }))
  const hourFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Damascus', hour: '2-digit', hourCycle: 'h23' })
  for (const event of views) hours[Number(hourFormat.format(new Date(event.createdAt)))].views++
  const length = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1
  const daily = Array.from({ length }, (_, index) => {
    const date = new Date(Date.parse(`${from}T12:00:00Z`) + index * 86400000).toISOString().slice(0, 10)
    return { date, views: views.filter((event) => eventDateKey(event.createdAt) === date).length, responses: filteredGuests.filter((guest) => eventDateKey(guest.respondedAt!) === date).length }
  })
  const lastSevenStart = Date.now() - 7 * 86400000
  const insights: NonNullable<InvitationAnalytics['insights']> = []
  const expected = summarizeAttendance(filteredGuests, false).expected
  if (expected > 0) insights.push({ key: 'expectedInsight', count: expected })
  const todayVisits = views.filter((event) => eventDateKey(event.createdAt) === eventDateKey(new Date())).length
  if (todayVisits > 0) insights.push({ key: 'todayInsight', count: todayVisits })
  const recent = filteredGuests.filter((guest) => guest.response === 'attending' && Date.parse(guest.respondedAt!) >= Date.now() - 86400000).length
  if (recent > 0) insights.push({ key: 'confirmedInsight', count: recent })
  if (views.length >= 5) { const hour = hours.reduce((best, item) => item.views > best.views ? item : best, hours[0]); if (hour.views > 1) insights.push({ key: 'hourInsight', count: hour.views, hour: hour.hour }) }
  return { visits: views.length, estimatedUnique: new Set(views.map((event) => event.visitorId).filter(Boolean)).size, opened: count('invitation_opened'), copied: count('link_copied'), received: filteredGuests.length, congratulations: messages.filter((message) => within(message.createdAt)).length, lastSevenDays: views.filter((event) => Date.parse(event.createdAt) >= lastSevenStart).length, daily, hours, map: count('map_clicked'), share: count('share_clicked'), calendar: count('calendar_clicked'), breakdown: (['invitation_opened', 'rsvp_started', 'rsvp_submitted', 'rsvp_updated', 'congratulations_submitted', 'guestbook_submitted', 'map_clicked', 'calendar_clicked', 'share_clicked', 'link_copied', 'music_played', 'gallery_opened', 'video_played', 'invitation_completed'] as AnalyticsEvent['type'][]).map((type) => ({ type, value: count(type) })).filter((item) => item.value > 0), insights }
}
export async function getCustomerWorkspace(customerId: string, invitationId?: string) {
  const db = useInvitationDataStore.getState().data
  const { customer, invitations } = getCustomerCatalog(customerId)
  if (!customer) throw new Error('customerNotFound')
  const invitation = invitationId ? invitations.find((item) => item.id === invitationId) : invitations[0]
  if (invitationId && !invitation) throw new Error('invitationNotFound')
  let data: CustomerWorkspaceData | null = null
  if (invitation) {
    const allGuests = joinedGuests(invitation.id)
    const guests = allGuests.filter((guest) => !guest.deletedAt)
    const allMessages = Object.values(db.messages).filter((message) => message.invitationId === invitation.id).map((message) => ({ ...message, isRead: Boolean(message.readAt) || message.isRead, isArchived: Boolean(message.deletedAt), isVisible: !message.isPrivate && message.isApproved && message.isVisible })).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const messages = allMessages.filter((message) => !message.deletedAt)
    const summary = summarizeAttendance(guests, invitation.hasGuestList)
    const registered = guests.filter((guest) => guest.registered)
    summary.registered = registered.length; summary.received = guests.filter((guest) => guest.response !== 'pending').length
    summary.pending = registered.filter((guest) => guest.response === 'pending').length
    summary.denominator = invitation.hasGuestList ? summary.received + summary.pending : summary.received
    summary.total = registered.length
    data = { invitation, guests, deletedGuests: allGuests.filter((guest) => guest.deletedAt), messages, deletedMessages: allMessages.filter((message) => message.deletedAt), activity: Object.values(db.activities).filter((activity) => activity.invitationId === invitation.id).sort((a, b) => b.at.localeCompare(a.at)), attendance: summary, analytics: analyticsFor(db.invitations[invitation.id], guests, messages, { preset: 'all' }) }
  }
  const notifications = Object.values(db.notifications).filter((notification) => notification.customerId === customerId && (!invitation || notification.invitationId === invitation.id)).map((notification) => ({ ...notification, isRead: Boolean(notification.readAt) || notification.isRead })).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { customer, invitations, data, notifications }
}
export async function getCustomerAnalytics(customerId: string, invitationId: string, range: AnalyticsRange) {
  const invitation = assertOwnedInvitation(customerId, invitationId)
  const guests = joinedGuests(invitationId).filter((guest) => !guest.deletedAt)
  const { start, end } = resolveAnalyticsRange(range, invitation.publishedAt)
  const filtered = guests.filter((guest) => guest.respondedAt && Date.parse(guest.respondedAt) >= start && Date.parse(guest.respondedAt) <= end)
  const messages = Object.values(useInvitationDataStore.getState().data.messages).filter((message) => message.invitationId === invitationId && !message.deletedAt)
  return { analytics: analyticsFor(invitation, guests, messages, range), attendance: summarizeAttendance(filtered, false) }
}
export async function updateDashboardMessage(customerId: string, invitationId: string, id: string, patch: Partial<GuestMessage>) {
  const invitation = assertOwnedInvitation(customerId, invitationId)
  const message = useInvitationDataStore.getState().data.messages[id]
  if (!message || message.invitationId !== invitationId) throw new Error('messageNotFound')
  if (patch.isRead === true && message.isRead && Object.keys(patch).length === 1) return
  const now = new Date().toISOString()
  if (patch.isVisible && (message.isPrivate || !invitation.allowGuestbook || !invitation.enabledFeatures.includes('guestbook'))) throw new Error('privateMessage')
  const next = { ...message, isFavorite: patch.isFavorite ?? message.isFavorite, isVisible: message.isPrivate ? false : patch.isVisible ?? message.isVisible, isApproved: patch.isVisible ? true : message.isApproved, isRead: patch.isRead ?? message.isRead, readAt: patch.isRead === true ? now : message.readAt, deletedAt: patch.deletedAt !== undefined ? patch.deletedAt : patch.isArchived ? now : message.deletedAt, isArchived: patch.isArchived ?? message.isArchived, updatedAt: now }
  useInvitationDataStore.getState().commit({ messages: { [id]: next } })
}
export async function saveDashboardGuest(customerId: string, invitationId: string, guest: DashboardGuest, response: GuestResponse['response'], companions: GuestResponse['companions']) {
  const existing = useInvitationDataStore.getState().data.guests[guest.id]
  const result = await saveUnifiedGuest(customerId, invitationId, { ...existing, ...guest, updatedAt: new Date().toISOString(), registered: existing?.registered ?? true, internalNote: guest.internalNote ?? existing?.internalNote ?? '', linkType: existing?.linkType ?? 'manual', plusOneAllowed: existing?.plusOneAllowed ?? 20 } as UnifiedGuest, response, companions)
  await checkCapacityWarning(customerId, invitationId)
  return result
}
export async function removeDashboardGuest(customerId: string, invitationId: string, guestId: string, restore = false) {
  assertOwnedInvitation(customerId, invitationId)
  const db = useInvitationDataStore.getState().data, guest = db.guests[guestId]
  if (!guest || guest.invitationId !== invitationId) throw new Error('guestNotFound')
  const now = new Date().toISOString(), deletedAt = restore ? null : now
  const changes: MockChanges = { guests: { [guestId]: { ...guest, updatedAt: now, deletedAt } } }
  const rsvp = db.rsvps[`rsvp-${guestId}`]
  if (rsvp) changes.rsvps = { [rsvp.id]: { ...rsvp, deletedAt, updatedAt: now } }
  const checkin = db.checkins[`checkin-${guestId}`]
  if (checkin) changes.checkins = { [checkin.id]: { ...checkin, deletedAt } }
  useInvitationDataStore.getState().commit(changes)
}
export async function checkInDashboardGuest(customerId: string, invitationId: string, guest: GuestResponse) {
  assertOwnedInvitation(customerId, invitationId)
  const db = useInvitationDataStore.getState().data
  if (!db.guests[guest.id] || db.guests[guest.id].invitationId !== invitationId || db.guests[guest.id].deletedAt || db.rsvps[`rsvp-${guest.id}`]?.response !== 'attending') throw new Error('guestNotFound')
  if (db.checkins[`checkin-${guest.id}`] && !db.checkins[`checkin-${guest.id}`].deletedAt) return
  const now = new Date().toISOString(), id = `checkin-${guest.id}`, activityId = createId('activity')
  useInvitationDataStore.getState().commit({ checkins: { [id]: { id, invitationId, guestId: guest.id, createdAt: now } }, activities: { [activityId]: { id: activityId, invitationId, guestId: guest.id, kind: 'checkin', guestName: guest.name, companions: 0, at: now } } })
}
export async function changeDashboardInvitation(customerId: string, invitationId: string, action: 'archive' | 'extend') {
  const invitation = assertOwnedInvitation(customerId, invitationId), now = new Date().toISOString()
  const expires = new Date(Math.max(Date.now(), invitation.expiresAt ? Date.parse(invitation.expiresAt) : 0)); expires.setMonth(expires.getMonth() + 3)
  const next = { ...invitation, ...(action === 'archive' ? { lifecycleStatus: 'archived' as const } : { expiresAt: expires.toISOString() }), updatedAt: now }
  const id = createId('status')
  useInvitationDataStore.getState().commit({ invitations: { [invitationId]: next }, notifications: { [id]: { id, customerId, invitationId, kind: 'status', type: 'invitation', title: { ar: 'تحديث حالة الدعوة', en: 'Invitation updated' }, description: invitation.event.title, href: `/dashboard/invitations/${invitationId}`, isRead: false, createdAt: now, updatedAt: now } } })
}
export async function requestDashboardEdit(customerId: string, invitationId: string, subject: string, message: string, details?: { type: string; additional: string; attachment?: ModificationRequest['attachment'] }) {
  assertOwnedInvitation(customerId, invitationId)
  if (subject.trim().length < 2 || message.trim().length < 3) throw new Error('invalidRequest')
  const now = new Date().toISOString(), id = createId('request')
  const request: ModificationRequest = { id, customerId, invitationId, type: details?.type ?? 'other', subject: subject.trim(), message: message.trim(), additional: details?.additional ?? '', attachment: details?.attachment, status: 'open', createdAt: now, updatedAt: now }
  useInvitationDataStore.getState().commit({ requests: { [id]: request } })
  return request
}
export async function saveCapacityPreferences(customerId: string, invitationId: string, settings: CapacitySettings) {
  assertOwnedInvitation(customerId, invitationId)
  const parsed = capacitySchema.parse(settings)
  useInvitationDataStore.getState().commit({ preferences: { [invitationId]: { ...parsed, id: invitationId, customerId, invitationId, updatedAt: new Date().toISOString() } } })
  await checkCapacityWarning(customerId, invitationId)
}
export async function checkCapacityWarning(customerId: string, invitationId: string) {
  const db = useInvitationDataStore.getState().data, settings = db.preferences[invitationId]
  if (!settings || settings.capacity === null) return
  const result = await getCustomerWorkspace(customerId, invitationId)
  const capacity = calculateCapacity(result.data!.attendance.expected, settings.capacity, settings.seatsPerTable, settings.reserve)
  const id = `capacity-${invitationId}-${settings.capacity}-${capacity.expected}`
  if (capacity.exceeds > 0 && !db.notifications[id]) { const now = new Date().toISOString(); const invitation = db.invitations[invitationId]; useInvitationDataStore.getState().commit({ notifications: { [id]: { id, customerId, invitationId, kind: 'capacity', type: 'invitation', title: { ar: 'الحضور المتوقع يتجاوز سعة المكان', en: 'Expected attendance exceeds capacity' }, description: invitation.event.title, href: `/dashboard/invitations/${invitationId}/rsvp?calculator=1`, isRead: false, createdAt: now, updatedAt: now } } }) }
}
export async function markAllCustomerNotifications(customerId: string, invitationId?: string) {
  const now = new Date().toISOString(), notifications: Record<string, Notification> = {}
  for (const notification of Object.values(useInvitationDataStore.getState().data.notifications)) if (notification.customerId === customerId && (!invitationId || notification.invitationId === invitationId)) notifications[notification.id] = { ...notification, isRead: true, readAt: now, updatedAt: now }
  useInvitationDataStore.getState().commit({ notifications })
}
export async function markAllMessagesRead(customerId: string, invitationId: string) {
  assertOwnedInvitation(customerId, invitationId)
  const now = new Date().toISOString(), messages: MockChanges['messages'] = {}
  for (const message of Object.values(useInvitationDataStore.getState().data.messages)) if (message.invitationId === invitationId && !message.deletedAt && !message.isRead) messages[message.id] = { ...message, isRead: true, readAt: now, updatedAt: now }
  useInvitationDataStore.getState().commit({ messages })
}
export const customerDashboardService = { getWorkspace: getCustomerWorkspace, getAnalytics: getCustomerAnalytics, saveGuest: saveDashboardGuest, removeGuest: removeDashboardGuest, updateMessage: updateDashboardMessage, requestModification: requestDashboardEdit }
export { canShareInvitation, useCustomerDashboardStore }
