import { SITE_CURRENCY, convertLegacyMoney } from '@/config/currency'
import { packageSchema, type InvitationFeature, type InvitationFont, type InvitationPackage, type InvitationSection, type InvitationTheme } from '@/types/invitation'
import type { TemplateCategory, TemplateLanguage } from '@/types/template'

export type WizardFieldKey = 'hostNames' | 'title' | 'date' | 'time' | 'venue' | 'address' | 'mapUrl' | 'invitationText' | 'guestNotes' | 'timeline'

export interface OccasionWizardConfig {
  id: TemplateCategory
  labelKey: string
  hostLabelKey: string
  fields: WizardFieldKey[]
}

const commonFields: WizardFieldKey[] = ['hostNames', 'title', 'date', 'time', 'venue', 'address', 'mapUrl', 'invitationText', 'guestNotes']

export const occasionWizardConfigs: Record<TemplateCategory, OccasionWizardConfig> = {
  wedding: { id: 'wedding', labelKey: 'occasions.wedding', hostLabelKey: 'wizard.fields.weddingHosts', fields: [...commonFields, 'timeline'] },
  engagement: { id: 'engagement', labelKey: 'occasions.engagement', hostLabelKey: 'wizard.fields.engagementHosts', fields: commonFields },
  graduation: { id: 'graduation', labelKey: 'occasions.graduation', hostLabelKey: 'wizard.fields.graduateName', fields: commonFields.filter((field) => field !== 'guestNotes') },
  birth: { id: 'birth', labelKey: 'occasions.birth', hostLabelKey: 'wizard.fields.birthHosts', fields: commonFields.filter((field) => field !== 'timeline') },
  birthday: { id: 'birthday', labelKey: 'occasions.birthday', hostLabelKey: 'wizard.fields.birthdayHost', fields: commonFields.filter((field) => field !== 'timeline') },
  opening: { id: 'opening', labelKey: 'occasions.opening', hostLabelKey: 'wizard.fields.openingHosts', fields: [...commonFields, 'timeline'] },
  conference: { id: 'conference', labelKey: 'occasions.conference', hostLabelKey: 'wizard.fields.conferenceHosts', fields: [...commonFields, 'timeline'] },
  special: { id: 'special', labelKey: 'occasions.special', hostLabelKey: 'wizard.fields.specialHosts', fields: [...commonFields, 'timeline'] },
}

export const supportedFontOptions: Array<{ id: InvitationFont; labelKey: string; family: string }> = [
  { id: 'naskh', labelKey: 'wizard.fonts.naskh', family: 'Noto Naskh Arabic' },
  { id: 'cormorant', labelKey: 'wizard.fonts.cormorant', family: 'Cormorant Garamond' },
  { id: 'manrope', labelKey: 'wizard.fonts.manrope', family: 'Manrope' },
  { id: 'playfair', labelKey: 'wizard.fonts.playfair', family: 'Playfair Display' },
]

export const invitationFeatureCatalog: Array<{ id: InvitationFeature; labelKey: string; descriptionKey: string; price: number }> = [
  { id: 'rsvp', labelKey: 'wizard.features.rsvp', descriptionKey: 'wizard.featureDescriptions.rsvp', price: convertLegacyMoney(0, 'SAR') },
  { id: 'guestbook', labelKey: 'wizard.features.guestbook', descriptionKey: 'wizard.featureDescriptions.guestbook', price: convertLegacyMoney(30, 'SAR') },
  { id: 'countdown', labelKey: 'wizard.features.countdown', descriptionKey: 'wizard.featureDescriptions.countdown', price: convertLegacyMoney(0, 'SAR') },
  { id: 'photo_gallery', labelKey: 'wizard.features.photoGallery', descriptionKey: 'wizard.featureDescriptions.photoGallery', price: convertLegacyMoney(25, 'SAR') },
  { id: 'music_player', labelKey: 'wizard.features.musicPlayer', descriptionKey: 'wizard.featureDescriptions.musicPlayer', price: convertLegacyMoney(20, 'SAR') },
  { id: 'event_timeline', labelKey: 'wizard.features.eventTimeline', descriptionKey: 'wizard.featureDescriptions.eventTimeline', price: convertLegacyMoney(15, 'SAR') },
  { id: 'location_map', labelKey: 'wizard.features.locationMap', descriptionKey: 'wizard.featureDescriptions.locationMap', price: convertLegacyMoney(0, 'SAR') },
  { id: 'add_to_calendar', labelKey: 'wizard.features.addToCalendar', descriptionKey: 'wizard.featureDescriptions.addToCalendar', price: convertLegacyMoney(10, 'SAR') },
  { id: 'personalized_links', labelKey: 'wizard.features.personalizedLinks', descriptionKey: 'wizard.featureDescriptions.personalizedLinks', price: convertLegacyMoney(45, 'SAR') },
  { id: 'qr_checkin', labelKey: 'wizard.features.qrCheckin', descriptionKey: 'wizard.featureDescriptions.qrCheckin', price: convertLegacyMoney(50, 'SAR') },
  { id: 'password_protection', labelKey: 'wizard.features.passwordProtection', descriptionKey: 'wizard.featureDescriptions.passwordProtection', price: convertLegacyMoney(20, 'SAR') },
  { id: 'memory_mode', labelKey: 'wizard.features.memoryMode', descriptionKey: 'wizard.featureDescriptions.memoryMode', price: convertLegacyMoney(35, 'SAR') },
]

export const defaultInvitationSections: InvitationSection[] = [
  { id: 'cover', labelKey: 'wizard.sections.cover', visible: true, order: 0 },
  { id: 'details', labelKey: 'wizard.sections.details', visible: true, order: 1 },
  { id: 'story', labelKey: 'wizard.sections.story', visible: true, order: 2 },
  { id: 'timeline', labelKey: 'wizard.sections.timeline', visible: true, order: 3 },
  { id: 'gallery', labelKey: 'wizard.sections.gallery', visible: true, order: 4 },
  { id: 'rsvp', labelKey: 'wizard.sections.rsvp', visible: true, order: 5 },
  { id: 'location', labelKey: 'wizard.sections.location', visible: true, order: 6 },
  { id: 'footer', labelKey: 'wizard.sections.footer', visible: true, order: 7 },
]

export const invitationPackages: InvitationPackage[] = packageSchema.array().parse([
  {
    id: 'essential',
    name: { ar: 'البداية', en: 'The beginning' },
    description: { ar: 'الأساسيات التي تجعل الدعوة واضحة وأنيقة.', en: 'The essentials for a clear, elegant invitation.' },
    price: convertLegacyMoney(0, 'SAR'),
    currency: SITE_CURRENCY,
    includedFeatures: ['rsvp', 'countdown', 'location_map', 'add_to_calendar'],
    highlighted: false,
  },
  {
    id: 'signature',
    name: { ar: 'الفصل الكامل', en: 'The full chapter' },
    description: { ar: 'تجربة أغنى للضيوف مع أدوات التفاعل الأكثر طلباً.', en: 'A richer guest experience with the most requested tools.' },
    price: convertLegacyMoney(99, 'SAR'),
    currency: SITE_CURRENCY,
    includedFeatures: ['rsvp', 'countdown', 'location_map', 'add_to_calendar', 'photo_gallery', 'music_player', 'event_timeline'],
    highlighted: true,
  },
  {
    id: 'bespoke',
    name: { ar: 'حكاية خاصة', en: 'A story of your own' },
    description: { ar: 'مساحة أوسع للتخصيص والميزات الخاصة حسب الطلب.', en: 'More room for customisation and considered extras.' },
    price: convertLegacyMoney(249, 'SAR'),
    currency: SITE_CURRENCY,
    includedFeatures: ['rsvp', 'guestbook', 'countdown', 'photo_gallery', 'music_player', 'event_timeline', 'location_map', 'add_to_calendar', 'personalized_links', 'qr_checkin', 'password_protection', 'memory_mode'],
    highlighted: false,
  },
])

export function createDefaultTheme(colorId: string, language: TemplateLanguage = 'ar'): InvitationTheme {
  return {
    colorId,
    fontId: 'naskh',
    language,
    openingEffect: 'page',
    customTexts: {
      openingLabel: '',
      rsvpLabel: '',
      footerNote: '',
    },
  }
}

export function createDefaultSections() {
  return defaultInvitationSections.map((section) => ({ ...section }))
}
