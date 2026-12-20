import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { invitationDraftSchema, type InvitationDraft } from '@/types/invitation'

interface InvitationDraftState {
  drafts: InvitationDraft[]
  saveDraft: (draft: InvitationDraft) => void
  deleteDraft: (draftId: string) => void
}

export const useInvitationDraftStore = create<InvitationDraftState>()(
  persist(
    (set) => ({
      drafts: [],
      saveDraft: (draft) => {
        const validDraft = invitationDraftSchema.parse(draft)
        set((state) => ({
          drafts: [validDraft, ...state.drafts.filter((item) => item.id !== validDraft.id)].slice(0, 20),
        }))
      },
      deleteDraft: (draftId) => set((state) => ({ drafts: state.drafts.filter((draft) => draft.id !== draftId) })),
    }),
    { name: 'riwaya-invitation-drafts' },
  ),
)
