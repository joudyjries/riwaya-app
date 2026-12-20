export function getLocalizedValue(value: { ar: string; en: string }, language: string) {
  return value[language === 'en' ? 'en' : 'ar']
}
