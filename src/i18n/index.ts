import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import ar from './locales/ar'
import en from './locales/en'

export const languageStorageKey = 'riwaya-language'

const storedLanguage = typeof window !== 'undefined' ? window.localStorage.getItem(languageStorageKey) : null
const initialLanguage = storedLanguage === 'en' ? 'en' : 'ar'

void i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  lng: initialLanguage,
  fallbackLng: 'ar',
  interpolation: { escapeValue: false },
})

export default i18n
