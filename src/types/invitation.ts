import { z } from 'zod'
import { SITE_CURRENCY } from '@/config/currency'

import { localizedTextSchema, templateCategoryIdSchema, templateColorSchema, templateLanguageSchema, type TemplateCategory, type TemplateLanguage } from '@/types/template'

export const invitationStatusSchema = z.enum([
  'draft',
  'pending_review',
  'awaiting_payment',
  'in_progress',
  'awaiting_approval',
  'published',
  'completed',
  'archived',
  'cancelled',
])

export const orderStatusSchema = z.enum(['draft', 'pending_review', 'awaiting_payment', 'in_progress', 'completed', 'cancelled'])
export const invitationFeatureSchema = z.enum([
  'rsvp',
  'guestbook',
  'countdown',
  'photo_gallery',
  'music_player',
  'event_timeline',
  'location_map',
  'add_to_calendar',
  'personalized_links',
  'qr_checkin',
  'password_protection',
  'memory_mode',
])
export const invitationFontSchema = z.enum(['naskh', 'cormorant', 'manrope', 'playfair'])
export const invitationOpeningEffectSchema = z.enum(['page', 'fade', 'none'])
export const invitationMediaKindSchema = z.enum(['image', 'audio'])
export const mediaAssetStatusSchema = z.enum(['local', 'uploading', 'ready', 'error'])

export const timelineItemSchema = z.object({
  id: z.string().min(1),
  time: z.string(),
  title: z.string(),
  description: z.string(),
})

export const eventDetailsDraftSchema = z.object({
  hostNames: z.string(),
  hostName: z.string().optional(),
  groomName: z.string().optional(),
  brideName: z.string().optional(),
  title: z.string(),
  date: z.string(),
  time: z.string(),
  venue: z.string(),
  address: z.string(),
  mapUrl: z.string(),
  invitationText: z.string(),
  guestNotes: z.string(),
  timeline: timelineItemSchema.array(),
})

export const eventDetailsSchema = eventDetailsDraftSchema.extend({
  hostNames: z.string().trim().min(2),
  title: z.string().trim().min(2),
  date: z.string().min(1),
  time: z.string().min(1),
  venue: z.string().trim().min(2),
  invitationText: z.string().trim().min(10),
  mapUrl: z.string().url().or(z.literal('')),
})

export function isCoupleOccasion(occasion: TemplateCategory) {
  return occasion === 'wedding' || occasion === 'engagement'
}

function validateOccasionPeople(value: { occasionId: TemplateCategory; eventDetails: z.infer<typeof eventDetailsDraftSchema> }, context: z.RefinementCtx) {
  const details = value.eventDetails
  if (isCoupleOccasion(value.occasionId) && (details.groomName !== undefined || details.brideName !== undefined)) {
    for (const field of ['groomName', 'brideName'] as const) {
      if ((details[field]?.trim().length ?? 0) < 2) context.addIssue({ code: 'custom', message: 'Required', path: ['eventDetails', field] })
    }
  } else if (!isCoupleOccasion(value.occasionId) && details.hostName !== undefined && details.hostName.trim().length < 2) {
    context.addIssue({ code: 'custom', message: 'Required', path: ['eventDetails', 'hostName'] })
  }
}

export const eventDetailsStepSchema = z.object({
  occasionId: templateCategoryIdSchema,
  eventDetails: eventDetailsSchema,
}).superRefine(validateOccasionPeople)

export const invitationThemeSchema = z.object({
  colorId: z.string().min(1),
  fontId: invitationFontSchema,
  language: templateLanguageSchema,
  openingEffect: invitationOpeningEffectSchema,
  customTexts: z.object({
    openingLabel: z.string(),
    rsvpLabel: z.string(),
    footerNote: z.string(),
  }),
})

export const invitationSectionSchema = z.object({
  id: z.string().min(1),
  labelKey: z.string().min(1),
  visible: z.boolean(),
  order: z.number().int().nonnegative(),
})

export const mediaAssetSchema = z.object({
  id: z.string().min(1),
  kind: invitationMediaKindSchema,
  name: z.string().min(1),
  mimeType: z.string().min(1),
  size: z.number().nonnegative(),
  url: z.string().min(1),
  status: mediaAssetStatusSchema,
  storageKey: z.string().optional(),
})

export const invitationFeaturesSchema = z.object({
  enabled: invitationFeatureSchema.array(),
})

export const contactDetailsDraftSchema = z.object({
  fullName: z.string(),
  email: z.string(),
  phone: z.string(),
})

export const contactDetailsSchema = contactDetailsDraftSchema.extend({
  fullName: z.string().trim().min(2),
  email: z.string().email(),
  phone: z.string().trim().min(7),
})

export const pricingLineItemSchema = z.object({
  id: z.string().min(1),
  label: localizedTextSchema,
  amount: z.number().nonnegative(),
})

export const pricingBreakdownSchema = z.object({
  currency: z.literal(SITE_CURRENCY),
  items: pricingLineItemSchema.array(),
  subtotal: z.number().nonnegative(),
  total: z.number().nonnegative(),
})

export const packageSchema = z.object({
  id: z.string().min(1),
  name: localizedTextSchema,
  description: localizedTextSchema,
  price: z.number().nonnegative(),
  currency: z.literal(SITE_CURRENCY),
  includedFeatures: invitationFeatureSchema.array(),
  highlighted: z.boolean(),
})

export const templateConfigurationSchema = z.object({
  templateId: z.string().min(1),
  occasionIds: templateCategoryIdSchema.array().min(1),
  requiredFields: z.string().array(),
  optionalFields: z.string().array(),
  supportedFonts: invitationFontSchema.array().min(1),
  availableColors: templateColorSchema.array(),
  sections: invitationSectionSchema.array(),
  supportedFeatures: invitationFeatureSchema.array(),
  livePreview: z.boolean(),
  previewMode: z.enum(['local', 'external', 'concept']),
  allowSectionReordering: z.boolean(),
  allowSectionVisibility: z.boolean(),
  allowImageUpload: z.boolean(),
  allowMusicUpload: z.boolean(),
})

export const invitationWizardSchema = z.object({
  templateId: z.string(),
  occasionId: templateCategoryIdSchema,
  eventDetails: eventDetailsDraftSchema,
  theme: invitationThemeSchema,
  sections: invitationSectionSchema.array(),
  features: invitationFeaturesSchema,
  media: mediaAssetSchema.array(),
  packageId: z.string(),
  contact: contactDetailsDraftSchema,
  orderNotes: z.string(),
})

export const invitationDraftSchema = invitationWizardSchema.extend({
  id: z.string().min(1),
  currentStep: z.number().int().min(1).max(6),
  status: invitationStatusSchema,
  pricing: pricingBreakdownSchema.optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
})

export const invitationSchema = invitationDraftSchema.extend({
  eventDetails: eventDetailsSchema,
  contact: contactDetailsSchema,
  packageId: z.string().min(1),
  status: invitationStatusSchema.exclude(['draft', 'cancelled']),
}).superRefine(validateOccasionPeople)

export const orderSchema = z.object({
  id: z.string().min(1),
  invitationDraftId: z.string().min(1),
  packageId: z.string().min(1),
  status: orderStatusSchema,
  pricing: pricingBreakdownSchema,
  contact: contactDetailsSchema,
  notes: z.string(),
  createdAt: z.string().min(1),
})

export type InvitationStatus = z.infer<typeof invitationStatusSchema>
export type OrderStatus = z.infer<typeof orderStatusSchema>
export type InvitationFeature = z.infer<typeof invitationFeatureSchema>
export type InvitationFont = z.infer<typeof invitationFontSchema>
export type InvitationOpeningEffect = z.infer<typeof invitationOpeningEffectSchema>
export type InvitationMediaKind = z.infer<typeof invitationMediaKindSchema>
export type MediaAssetStatus = z.infer<typeof mediaAssetStatusSchema>
export type TimelineItem = z.infer<typeof timelineItemSchema>
export type EventDetails = z.infer<typeof eventDetailsSchema>
export type EventDetailsDraft = z.infer<typeof eventDetailsDraftSchema>
export type InvitationTheme = z.infer<typeof invitationThemeSchema>
export type InvitationSection = z.infer<typeof invitationSectionSchema>
export type MediaAsset = z.infer<typeof mediaAssetSchema>
export type InvitationFeatures = z.infer<typeof invitationFeaturesSchema>
export type ContactDetails = z.infer<typeof contactDetailsSchema>
export type ContactDetailsDraft = z.infer<typeof contactDetailsDraftSchema>
export type PricingLineItem = z.infer<typeof pricingLineItemSchema>
export type PricingBreakdown = z.infer<typeof pricingBreakdownSchema>
export type InvitationPackage = z.infer<typeof packageSchema>
export type Package = InvitationPackage
export type TemplateConfiguration = z.infer<typeof templateConfigurationSchema>
export type InvitationWizardValues = z.infer<typeof invitationWizardSchema>
export type InvitationDraft = z.infer<typeof invitationDraftSchema>
export type Invitation = z.infer<typeof invitationSchema>
export type Order = z.infer<typeof orderSchema>

export type InvitationOccasion = TemplateCategory
export type InvitationLanguage = TemplateLanguage
