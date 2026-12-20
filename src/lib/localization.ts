import type { Language } from '@/types/common'
import type { LocalizedText } from '@/types/template'

export function getLocalizedText(value: LocalizedText, language: Language | string) {
  return value[language === 'en' ? 'en' : 'ar']
}
