import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface FavoritesState {
  favoriteIds: string[]
  toggleFavorite: (templateId: string) => void
  isFavorite: (templateId: string) => boolean
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favoriteIds: [],
      toggleFavorite: (templateId) => {
        set((state) => ({
          favoriteIds: state.favoriteIds.includes(templateId)
            ? state.favoriteIds.filter((id) => id !== templateId)
            : [...state.favoriteIds, templateId],
        }))
      },
      isFavorite: (templateId) => get().favoriteIds.includes(templateId),
    }),
    { name: 'riwaya-template-favorites' },
  ),
)
