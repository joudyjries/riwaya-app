import { isCoupleOccasion, type EventDetailsDraft } from '@/types/invitation'
import type { TemplateCategory, TemplateLanguage } from '@/types/template'

const titles: Record<TemplateCategory, { ar: string; en: string }> = {
  wedding: { ar: 'عرس', en: 'Wedding' },
  engagement: { ar: 'خطوبة', en: 'Engagement' },
  graduation: { ar: 'تخرّج', en: 'Graduation' },
  birthday: { ar: 'عيد ميلاد', en: 'Birthday' },
  opening: { ar: 'افتتاح', en: 'Opening' },
  birth: { ar: 'استقبال مولود', en: 'New baby' },
  conference: { ar: 'مؤتمر', en: 'Conference' },
  special: { ar: 'مناسبة خاصة', en: 'Special occasion' },
}

export function getOccasionTitle(occasion: TemplateCategory, language: TemplateLanguage) {
  return titles[occasion][language]
}

export function joinCoupleNames(groom: string | undefined, bride: string | undefined, language: TemplateLanguage) {
  return [groom?.trim(), bride?.trim()].filter(Boolean).join(language === 'ar' ? ' و ' : ' & ')
}

export function normalizeOccasionDetails(details: EventDetailsDraft, occasion: TemplateCategory, language: TemplateLanguage): EventDetailsDraft {
  const groomName = details.groomName ?? ''
  const brideName = details.brideName ?? ''
  const hostName = details.hostName ?? (isCoupleOccasion(occasion) ? '' : details.hostNames)
  return {
    ...details,
    title: getOccasionTitle(occasion, language),
    groomName,
    brideName,
    hostName,
    hostNames: isCoupleOccasion(occasion)
      ? joinCoupleNames(groomName, brideName, language) || details.hostNames
      : hostName,
  }
}
