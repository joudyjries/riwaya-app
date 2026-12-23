import { createId } from '@/lib/id'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { analyticsEventSchema, guestInputSchema, type ActivityLog, type AnalyticsEvent, type MockChanges, type Notification, type UnifiedGuest, type UnifiedInvitation, type UnifiedMessage } from '@/features/invitations/mock/domain'
import type { InvitationGuestbookRequest, InvitationRsvpRequest } from '@/types/invitation-engine'
import { normalizeArabicSearch } from '@/features/customer/customer-domain'

const clock = () => new Date().toISOString()
const guestKey = (invitationId: string) => `riwaya-local-guest:${invitationId}`
export function rememberedGuestToken(invitationId: string) { try { return localStorage.getItem(guestKey(invitationId)) ?? undefined } catch { return undefined } }
function rememberGuest(invitationId: string, token: string) { try { localStorage.setItem(guestKey(invitationId), token) } catch { /* session updates still work; persistence banner explains storage limits */ } }
function browserIdentity() {
  try { const key = 'riwaya-anonymous-browser'; let id = localStorage.getItem(key); if (!id) { id = createId('browser'); localStorage.setItem(key, id) } return id } catch { return undefined }
}
function browsingSession() { try { let id = sessionStorage.getItem('riwaya-visit-session'); if (!id) { id = createId('session'); sessionStorage.setItem('riwaya-visit-session', id) } return id } catch { return undefined } }
const ephemeralDedupe = new Set<string>()
export async function trackInvitationEvent(invitationId: string, type: AnalyticsEvent['type'], options: { preview?: boolean; once?: boolean; guestId?: string; mode?: string } = {}) {
  if (options.preview || options.mode === 'preview') return false
  const store = useInvitationDataStore.getState()
  const invitation = store.data.invitations[invitationId]
  if (!invitation || !['published', 'memory_mode'].includes(invitation.lifecycleStatus) || (invitation.expiresAt && Date.parse(invitation.expiresAt) < Date.now())) return false
  const feature = ({ rsvp_started: 'rsvp', rsvp_submitted: 'rsvp', rsvp_updated: 'rsvp', map_clicked: 'location_map', calendar_clicked: 'add_to_calendar', music_played: 'music_player', gallery_opened: 'photo_gallery', guestbook_submitted: 'guestbook' } as Record<string, string>)[type]
  if (feature && !invitation.enabledFeatures.includes(feature as typeof invitation.enabledFeatures[number])) return false
  const session = browsingSession()
  const dedupeKey = options.once ? `${invitationId}:${type}:${session ?? 'memory'}` : undefined
  if (dedupeKey && (ephemeralDedupe.has(dedupeKey) || Object.values(store.data.analytics).some((event) => event.dedupeKey === dedupeKey))) return false
  if (dedupeKey) ephemeralDedupe.add(dedupeKey)
  const event = analyticsEventSchema.parse({ id: createId('event'), invitationId, type, createdAt: clock(), visitorId: browserIdentity(), linkGuestId: options.mode === 'personal' ? options.guestId : undefined, dedupeKey })
  store.commit({ analytics: { [event.id]: event } })
  return true
}
export function assertOwnedInvitation(customerId: string, invitationId: string) {
  const invitation = useInvitationDataStore.getState().data.invitations[invitationId]
  if (!invitation || invitation.ownerCustomerId !== customerId) throw new Error('invitationNotFound')
  return invitation
}
function assertPublicInvitation(invitationId: string, feature: 'rsvp' | 'guestbook') {
  const invitation = useInvitationDataStore.getState().data.invitations[invitationId]
  if (!invitation || !['published', 'memory_mode'].includes(invitation.lifecycleStatus) || (feature === 'rsvp' && invitation.lifecycleStatus === 'memory_mode') || (invitation.expiresAt && Date.parse(invitation.expiresAt) < Date.now()) || !invitation.enabledFeatures.includes(feature) || (feature === 'guestbook' && !invitation.allowGuestbook)) throw new Error(`invitation.${feature}.unavailable`)
  return invitation
}
function activityChanges(invitation: UnifiedInvitation, activity: ActivityLog, kind: Notification['kind']): Pick<MockChanges, 'activities' | 'notifications'> {
  const id = `notification-${activity.id}`
  const title = kind === 'private_message' ? { ar: 'وصلتك رسالة خاصة', en: 'A private message arrived' } : kind === 'congratulations' ? { ar: 'وصلت كلمة جميلة', en: 'A kind wish arrived' } : kind === 'declined' ? { ar: 'اعتذار عن الحضور', en: 'A guest declined' } : kind === 'rsvp_updated' ? { ar: 'تعديل على أحد الردود', en: 'A response was updated' } : { ar: 'تأكيد وردّ جديد', en: 'A new guest response' }
  const notification: Notification = { id, invitationId: invitation.id, customerId: invitation.ownerCustomerId, entityId: activity.messageId ?? activity.guestId, kind, type: 'rsvp', title, description: { ar: activity.guestName, en: activity.guestNameEn ?? activity.guestName }, href: `/dashboard/invitations/${invitation.id}/${activity.messageId ? 'guestbook?message=' + activity.messageId : 'rsvp?guest=' + activity.guestId}`, isRead: false, createdAt: activity.at, updatedAt: activity.at }
  return { activities: { [activity.id]: activity }, notifications: { [id]: notification } }
}
function publicGuest(invitation: UnifiedInvitation, name: string, token?: string) {
  const db = useInvitationDataStore.getState().data
  const effectiveToken = token ?? rememberedGuestToken(invitation.id)
  const found = effectiveToken ? Object.values(db.guests).find((guest) => guest.invitationId === invitation.id && guest.personalToken === effectiveToken && !guest.deletedAt) : undefined
  if (token && !found) throw new Error('invitation.access.invalidToken')
  const at = clock()
  return found ? { ...found, name: name.trim(), updatedAt: at, linkType: token ? 'personal' as const : found.linkType } : { id: createId('guest'), invitationId: invitation.id, name: name.trim(), email: '', phone: '', message: '', checkedIn: false, internalNote: '', registered: false, plusOneAllowed: invitation.maxCompanions, personalToken: createId('rwy_token'), linkType: 'public' as const, createdAt: at, updatedAt: at }
}
function mergeChanges(target: MockChanges, source: MockChanges) { for (const [table, records] of Object.entries(source)) Object.assign(target, { [table]: { ...(target[table as keyof MockChanges] ?? {}), ...records } }) }
function includeCapacityWarning(invitation: UnifiedInvitation, changes: MockChanges) {
  const db = useInvitationDataStore.getState().data, settings = db.preferences[invitation.id]
  if (!settings || settings.capacity === null) return
  const guests = { ...db.guests, ...changes.guests }, rsvps = { ...db.rsvps, ...changes.rsvps }
  const expected = Object.values(rsvps).filter((rsvp) => rsvp.invitationId === invitation.id && !rsvp.deletedAt && !guests[rsvp.guestId]?.deletedAt && rsvp.response === 'attending').reduce((total, rsvp) => total + 1 + rsvp.companions.filter((companion) => companion.confirmed).length, 0)
  const id = `capacity-${invitation.id}-${settings.capacity}-${expected}`
  if (expected <= settings.capacity || db.notifications[id]) return
  const now = clock()
  mergeChanges(changes, { notifications: { [id]: { id, customerId: invitation.ownerCustomerId, invitationId: invitation.id, kind: 'capacity', type: 'invitation', title: { ar: 'الحضور المتوقع يتجاوز سعة المكان', en: 'Expected attendance exceeds capacity' }, description: invitation.event.title, href: `/dashboard/invitations/${invitation.id}/rsvp?calculator=1`, isRead: false, createdAt: now, updatedAt: now } } })
}
function addMessage(invitation: UnifiedInvitation, guest: UnifiedGuest, text: string, source: UnifiedMessage['source'], isPrivate = false) {
  const db = useInvitationDataStore.getState().data
  const existing = (source === 'rsvp' ? db.messages[`wish-rsvp-${guest.id}`] : undefined) ?? Object.values(db.messages).find((message) => message.invitationId === invitation.id && message.guestId === guest.id && !message.deletedAt && (source === 'rsvp' && message.sourceId === `rsvp-${guest.id}` || normalizeArabicSearch(message.message) === normalizeArabicSearch(text)))
  const at = clock()
  if (existing && existing.message === text.trim() && (!isPrivate || existing.isPrivate)) return { message: existing, changes: {} as MockChanges }
  const message: UnifiedMessage = { ...existing, id: existing?.id ?? (source === 'rsvp' ? `wish-rsvp-${guest.id}` : createId('message')), invitationId: invitation.id, guestId: guest.id, guestName: guest.name, message: text.trim(), source: existing?.source ?? source, sourceId: existing?.sourceId ?? (source === 'rsvp' ? `rsvp-${guest.id}` : undefined), isRead: false, readAt: null, isFavorite: existing?.isFavorite ?? false, isArchived: existing?.isArchived ?? false, isPrivate: existing?.isPrivate || isPrivate, isApproved: !invitation.guestbookRequiresApproval, isVisible: !isPrivate && !existing?.isPrivate && !invitation.guestbookRequiresApproval && invitation.allowGuestbook, createdAt: existing?.createdAt ?? at, updatedAt: at }
  return { message, changes: { messages: { [message.id]: message } } as MockChanges }
}
export async function submitUnifiedRsvp(request: InvitationRsvpRequest) {
  const invitation = assertPublicInvitation(request.invitationId, 'rsvp')
  const guest = publicGuest(invitation, request.guestName, request.guestToken)
  if (request.companionCount > Math.min(invitation.maxCompanions, guest.plusOneAllowed)) throw new Error('invitation.rsvp.companionsLimit')
  const db = useInvitationDataStore.getState().data
  const previous = db.rsvps[`rsvp-${guest.id}`]
  const at = clock()
  const companions = Array.from({ length: request.response === 'attending' ? request.companionCount : 0 }, (_, index) => ({ id: `${guest.id}-companion-${index}`, name: request.companionNames[index]?.trim() ?? '', confirmed: true }))
  const changed = !previous || Boolean(previous.deletedAt) || previous.response !== request.response || JSON.stringify(previous.companions) !== JSON.stringify(companions) || guest.message !== request.note || db.guests[guest.id]?.name !== guest.name
  const changes: MockChanges = {}
  const updatedGuest = { ...guest, message: request.note, updatedAt: at }
  if (changed) {
    const rsvp = { id: `rsvp-${guest.id}`, invitationId: invitation.id, guestId: guest.id, response: request.response, companions, createdAt: previous && previous.response !== 'pending' ? previous.createdAt : at, updatedAt: at, at }
    changes.guests = { [guest.id]: updatedGuest }; changes.rsvps = { [rsvp.id]: rsvp }
    const activity: ActivityLog = { id: createId('activity'), invitationId: invitation.id, guestId: guest.id, kind: previous && previous.response !== 'pending' ? 'edited' : request.response, guestName: guest.name, companions: companions.length, at, response: request.response }
    mergeChanges(changes, activityChanges(invitation, activity, previous && previous.response !== 'pending' ? 'rsvp_updated' : request.response === 'declined' ? 'declined' : 'rsvp_new'))
    const type = previous && previous.response !== 'pending' ? 'rsvp_updated' : 'rsvp_submitted'
    const event: AnalyticsEvent = { id: createId('event'), invitationId: invitation.id, type, createdAt: at, visitorId: browserIdentity() }; changes.analytics = { [event.id]: event }
  }
  if (request.congratulations.trim()) {
    const result = addMessage(invitation, updatedGuest, request.congratulations, 'rsvp')
    mergeChanges(changes, result.changes)
    if (Object.keys(result.changes).length) {
      // One submission creates one relevant feed item and notification, while the message has its own record.
      if (!changed) mergeChanges(changes, activityChanges(invitation, { id: createId('activity'), invitationId: invitation.id, guestId: guest.id, messageId: result.message.id, kind: 'message', guestName: guest.name, companions: 0, at }, result.message.isPrivate ? 'private_message' : 'congratulations'))
      const event: AnalyticsEvent = { id: createId('event'), invitationId: invitation.id, type: 'congratulations_submitted', createdAt: at }; mergeChanges(changes, { analytics: { [event.id]: event } })
    }
  }
  includeCapacityWarning(invitation, changes)
  useInvitationDataStore.getState().commit(changes)
  if (guest.personalToken) rememberGuest(invitation.id, guest.personalToken)
  return { guest: updatedGuest, rsvp: useInvitationDataStore.getState().data.rsvps[`rsvp-${guest.id}`], updated: Boolean(previous && previous.response !== 'pending') }
}
export async function submitUnifiedGuestbook(request: InvitationGuestbookRequest) {
  const invitation = assertPublicInvitation(request.invitationId, 'guestbook')
  const guest = publicGuest(invitation, request.guestName, request.guestToken)
  const { message, changes } = addMessage(invitation, guest, request.message, 'guestbook', request.isPrivate)
  if (Object.keys(changes).length) {
    changes.guests = { [guest.id]: guest }
    const at = clock()
    mergeChanges(changes, activityChanges(invitation, { id: createId('activity'), invitationId: invitation.id, guestId: guest.id, messageId: message.id, kind: 'message', guestName: guest.name, companions: 0, at }, message.isPrivate ? 'private_message' : 'congratulations'))
    const event: AnalyticsEvent = { id: createId('event'), invitationId: invitation.id, type: 'guestbook_submitted', createdAt: at }; changes.analytics = { [event.id]: event }
    useInvitationDataStore.getState().commit(changes)
  }
  if (guest.personalToken) rememberGuest(invitation.id, guest.personalToken)
  return { message, moderationRequired: !message.isApproved }
}
export async function saveUnifiedGuest(customerId: string, invitationId: string, input: UnifiedGuest, response: 'attending' | 'declined' | 'maybe' | 'pending', companions: { id: string; name: string; confirmed: boolean }[]) {
  const invitation = assertOwnedInvitation(customerId, invitationId)
  guestInputSchema.parse({ ...input, response, companions })
  const db = useInvitationDataStore.getState().data
  const existing = db.guests[input.id]
  if (existing && existing.invitationId !== invitationId) throw new Error('guestNotFound')
  const phone = normalizeArabicSearch(input.phone).replace(/[^0-9]/g, '')
  const duplicate = Object.values(db.guests).find((guest) => guest.id !== input.id && guest.invitationId === invitationId && !guest.deletedAt && ((phone && normalizeArabicSearch(guest.phone).replace(/[^0-9]/g, '') === phone) || (input.email && guest.email.toLowerCase() === input.email.toLowerCase())))
  if (duplicate) throw new Error('duplicateGuest')
  const at = clock()
  const previous = db.rsvps[`rsvp-${input.id}`]
  const guest: UnifiedGuest = { ...existing, ...input, invitationId, registered: existing?.registered ?? true, personalToken: existing?.personalToken ?? createId('rwy_token'), plusOneAllowed: existing?.plusOneAllowed ?? 20, linkType: existing?.linkType ?? 'manual', createdAt: existing?.createdAt ?? at, updatedAt: at }
  const rsvp = { id: `rsvp-${guest.id}`, invitationId, guestId: guest.id, response, companions, at, createdAt: previous?.createdAt ?? at, updatedAt: at }
  const changes: MockChanges = { guests: { [guest.id]: guest } }
  if (!invitation.dashboard.hasGuestList && guest.registered) changes.invitations = { [invitationId]: { ...invitation, dashboard: { ...invitation.dashboard, hasGuestList: true }, updatedAt: at } }
  if (!previous || previous.response !== response || JSON.stringify(previous.companions) !== JSON.stringify(companions)) {
    changes.rsvps = { [rsvp.id]: rsvp }
    if (response !== 'pending') mergeChanges(changes, activityChanges(invitation, { id: createId('activity'), invitationId, guestId: guest.id, kind: previous && previous.response !== 'pending' ? 'edited' : response, guestName: guest.name, companions: response === 'attending' ? companions.filter((item) => item.confirmed).length : 0, at, response }, previous && previous.response !== 'pending' ? 'rsvp_updated' : 'rsvp_new'))
  }
  useInvitationDataStore.getState().commit(changes)
  return guest
}
