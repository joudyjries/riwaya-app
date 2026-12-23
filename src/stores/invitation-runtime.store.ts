import { create } from 'zustand'
import { useInvitationDataStore } from './invitation-data.store'
import { createId } from '@/lib/id'
import type { CentralGuestSeed, CentralInvitationSeed } from '@/features/invitations/central-data'
import type { InvitationGuestbookMessage } from '@/types/invitation-engine'
import type { MockDatabase } from '@/features/invitations/mock/domain'

interface InvitationCheckInRecord { id: string; invitationId: string; guestId: string; checkedInAt: string }
interface InvitationVisitRecord { invitationId: string; visitorKey?: string; visitedAt: string }
function projection(db: MockDatabase) {
  return {
    invitations: Object.values(db.invitations) as CentralInvitationSeed[],
    guests: Object.values(db.guests).filter((guest) => !guest.deletedAt).map((guest): CentralGuestSeed => {
      const rsvp = db.rsvps[`rsvp-${guest.id}`]
      return { id: guest.id, invitationId: guest.invitationId, name: guest.name, email: guest.email, phone: guest.phone, response: !rsvp?.deletedAt ? rsvp?.response ?? 'pending' : 'pending', plusOneAllowed: guest.plusOneAllowed, companionNames: rsvp?.companions.map((companion) => companion.name) ?? [], personalToken: guest.personalToken, message: guest.message, checkedIn: Object.values(db.checkins).some((entry) => entry.guestId === guest.id && !entry.deletedAt) }
    }),
    guestbook: Object.values(db.messages).filter((message) => !message.deletedAt).map((message): InvitationGuestbookMessage => ({ id: message.id, invitationId: message.invitationId, guestId: message.guestId, guestName: message.guestName, message: message.message, isPrivate: message.isPrivate, isVisible: message.isVisible && !message.isPrivate, isApproved: message.isApproved, createdAt: message.createdAt })),
    checkIns: Object.values(db.checkins).filter((entry) => !entry.deletedAt).map((entry) => ({ id: entry.id, guestId: entry.guestId, invitationId: entry.invitationId, checkedInAt: entry.createdAt })),
    visits: Object.values(db.analytics).filter((event) => event.type === 'invitation_viewed').map((event) => ({ invitationId: event.invitationId, visitorKey: event.visitorId, visitedAt: event.createdAt })),
  }
}
/** Compatibility projection only: all mutations and persistence belong to the unified repository. */
export const useInvitationRuntimeStore = create(() => ({
  ...projection(useInvitationDataStore.getState().data),
  updateInvitation: (id: string, patch: Partial<CentralInvitationSeed>) => { const invitation = useInvitationDataStore.getState().data.invitations[id]; if (invitation) useInvitationDataStore.getState().commit({ invitations: { [id]: { ...invitation, ...patch, id, updatedAt: new Date().toISOString() } } }) },
  upsertGuest: (guest: CentralGuestSeed) => {
    const now = new Date().toISOString(), db = useInvitationDataStore.getState().data, existing = db.guests[guest.id]
    useInvitationDataStore.getState().commit({ guests: { [guest.id]: { ...existing, ...guest, updatedAt: now, createdAt: existing?.createdAt ?? now, registered: existing?.registered ?? true, internalNote: existing?.internalNote ?? '', linkType: existing?.linkType ?? 'personal' } }, rsvps: { [`rsvp-${guest.id}`]: { id: `rsvp-${guest.id}`, invitationId: guest.invitationId, guestId: guest.id, response: guest.response, companions: guest.companionNames.map((name, index) => ({ id: `${guest.id}-companion-${index}`, name, confirmed: guest.response === 'attending' })), createdAt: db.rsvps[`rsvp-${guest.id}`]?.createdAt ?? now, updatedAt: now, at: now } } })
  },
  addGuestbookMessage: (message: InvitationGuestbookMessage) => useInvitationDataStore.getState().commit({ messages: { [message.id]: { ...message, source: 'guestbook', isFavorite: false, isArchived: false, isRead: false, isVisible: !message.isPrivate && message.isVisible, updatedAt: message.createdAt } } }),
  updateGuestbookMessage: (id: string, patch: Partial<InvitationGuestbookMessage>) => { const message = useInvitationDataStore.getState().data.messages[id]; if (message) useInvitationDataStore.getState().commit({ messages: { [id]: { ...message, ...patch, id, isVisible: !message.isPrivate && !patch.isPrivate && (patch.isVisible ?? message.isVisible), updatedAt: new Date().toISOString() } } }) },
  addCheckIn: (record: InvitationCheckInRecord) => useInvitationDataStore.getState().commit({ checkins: { [`checkin-${record.guestId}`]: { id: `checkin-${record.guestId}`, guestId: record.guestId, invitationId: record.invitationId, createdAt: record.checkedInAt } } }),
  addVisit: (record: InvitationVisitRecord) => { const id = createId('visit'); useInvitationDataStore.getState().commit({ analytics: { [id]: { id, invitationId: record.invitationId, type: 'invitation_viewed', visitorId: record.visitorKey, createdAt: record.visitedAt } } }) },
}))
const unsubscribe = useInvitationDataStore.subscribe((state) => useInvitationRuntimeStore.setState(projection(state.data)))
if (import.meta.hot) import.meta.hot.dispose(unsubscribe)
export type { InvitationCheckInRecord, InvitationVisitRecord }
