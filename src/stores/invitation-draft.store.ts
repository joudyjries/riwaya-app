import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CURRENCY_STORAGE_VERSION } from '@/config/currency'
import { migrateInvitationDraftCurrencyState } from '@/lib/currency-migration'

import { invitationDraftSchema, type InvitationDraft } from '@/types/invitation'

interface InvitationDraftState {
  currencyVersion: typeof CURRENCY_STORAGE_VERSION
  drafts: InvitationDraft[]
  saveDraft: (draft: InvitationDraft) => void
  deleteDraft: (draftId: string) => void
}

export const useInvitationDraftStore = create<InvitationDraftState>()(
  persist(
    (set) => ({
      currencyVersion: CURRENCY_STORAGE_VERSION,
      drafts: [],
      saveDraft: (draft) => {
        const validDraft = invitationDraftSchema.parse(draft)
        set((state) => ({
          drafts: [validDraft, ...state.drafts.filter((item) => item.id !== validDraft.id)].slice(0, 20),
        }))
      },
      deleteDraft: (draftId) => set((state) => ({ drafts: state.drafts.filter((draft) => draft.id !== draftId) })),
    }),
    { name: 'riwaya-invitation-drafts', version: 1, migrate: (state) => migrateInvitationDraftCurrencyState(state) as InvitationDraftState },
  ),
)
