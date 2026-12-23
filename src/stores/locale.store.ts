import { create } from 'zustand'

import i18n, { languageStorageKey } from '@/i18n'
import type { Language } from '@/types/common'

interface LocaleState {
  language: Language
  setLanguage: (language: Language) => void
}

const initialLanguage: Language = i18n.language === 'en' ? 'en' : 'ar'

export const useLocaleStore = create<LocaleState>((set) => ({
  language: initialLanguage,
  setLanguage: (language) => {
    void i18n.changeLanguage(language)
    if (typeof window !== 'undefined') {
      try { window.localStorage.setItem(languageStorageKey, language) } catch { /* The current tab still changes language. */ }
      document.documentElement.lang = language
      document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    }
    set({ language })
  },
}))
