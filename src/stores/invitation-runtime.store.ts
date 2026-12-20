import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { centralGuestSeeds, centralGuestbookSeeds, centralInvitationSeeds, type CentralGuestSeed, type CentralInvitationSeed } from '@/features/invitations/central-data'
import type { InvitationGuestbookMessage } from '@/types/invitation-engine'

interface InvitationCheckInRecord {
  id: string
  invitationId: string
  guestId: string
  checkedInAt: string
}

interface InvitationVisitRecord {
  invitationId: string
  visitorKey?: string
  visitedAt: string
}

interface InvitationRuntimeState {
  invitations: CentralInvitationSeed[]
  guests: CentralGuestSeed[]
  guestbook: InvitationGuestbookMessage[]
  checkIns: InvitationCheckInRecord[]
  visits: InvitationVisitRecord[]
  updateInvitation: (id: string, patch: Partial<CentralInvitationSeed>) => void
  upsertGuest: (guest: CentralGuestSeed) => void
  addGuestbookMessage: (message: InvitationGuestbookMessage) => void
  updateGuestbookMessage: (id: string, patch: Partial<InvitationGuestbookMessage>) => void
  addCheckIn: (record: InvitationCheckInRecord) => void
  addVisit: (record: InvitationVisitRecord) => void
}

export const useInvitationRuntimeStore = create<InvitationRuntimeState>()(persist((set) => ({
  invitations: centralInvitationSeeds,
  guests: centralGuestSeeds,
  guestbook: centralGuestbookSeeds,
  checkIns: [],
  visits: [],
  updateInvitation: (id, patch) => set((state) => ({ invitations: state.invitations.map((item) => item.id === id ? { ...item, ...patch } : item) })),
  upsertGuest: (guest) => set((state) => ({ guests: state.guests.some((item) => item.id === guest.id) ? state.guests.map((item) => item.id === guest.id ? guest : item) : [guest, ...state.guests] })),
  addGuestbookMessage: (message) => set((state) => ({ guestbook: [message, ...state.guestbook] })),
  updateGuestbookMessage: (id, patch) => set((state) => ({ guestbook: state.guestbook.map((item) => item.id === id ? { ...item, ...patch } : item) })),
  addCheckIn: (record) => set((state) => ({ checkIns: state.checkIns.some((item) => item.guestId === record.guestId) ? state.checkIns : [record, ...state.checkIns], guests: state.guests.map((guest) => guest.id === record.guestId ? { ...guest, checkedIn: true } : guest) })),
  addVisit: (record) => set((state) => ({ visits: [record, ...state.visits].slice(0, 1000), invitations: state.invitations.map((item) => item.id === record.invitationId ? { ...item, viewCount: item.viewCount + 1 } : item) })),
}), { name: 'riwaya-invitation-runtime' }))

export type { InvitationCheckInRecord, InvitationVisitRecord }
