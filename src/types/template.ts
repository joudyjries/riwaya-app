import { z } from 'zod'
import { SITE_CURRENCY } from '@/config/currency'

export const localizedTextSchema = z.object({
  ar: z.string().min(1),
  en: z.string().min(1),
})

export const templateLanguageSchema = z.enum(['ar', 'en'])
export const templateStatusSchema = z.enum(['ready', 'on_demand', 'coming_soon', 'draft'])
export const templateCategoryIdSchema = z.enum(['wedding', 'engagement', 'graduation', 'birth', 'birthday', 'opening', 'conference', 'special'])
export const templateStyleSchema = z.enum(['royal', 'classic', 'minimal', 'floral', 'modern', 'cinematic'])
export const templateDeliveryUnitSchema = z.enum(['days', 'weeks'])

export const templateColorSchema = z.object({
  id: z.string().min(1),
  labelKey: z.string().min(1),
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
})

export const templateDeliveryTimeSchema = z.object({
  value: z.number().positive(),
  unit: templateDeliveryUnitSchema,
})

export const invitationTemplateSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: localizedTextSchema,
  description: localizedTextSchema,
  categoryIds: templateCategoryIdSchema.array().min(1),
  styles: templateStyleSchema.array().min(1),
  colors: templateColorSchema.array().min(1),
  coverImage: z.string().min(1),
  gallery: z.string().min(1).array().min(1),
  videoUrl: z.string().url().optional(),
  demoUrl: z.string().min(1).optional(),
  status: templateStatusSchema,
  price: z.number().nonnegative().optional(),
  currency: z.literal(SITE_CURRENCY).optional(),
  deliveryTime: templateDeliveryTimeSchema.optional(),
  features: z.string().min(1).array(),
  supportedLanguages: templateLanguageSchema.array().min(1),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
  allowEmbed: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
})

export type LocalizedText = z.infer<typeof localizedTextSchema>
export type TemplateLanguage = z.infer<typeof templateLanguageSchema>
export type TemplateStatus = z.infer<typeof templateStatusSchema>
export type TemplateCategory = z.infer<typeof templateCategoryIdSchema>
export type TemplateStyle = z.infer<typeof templateStyleSchema>
export type TemplateColor = z.infer<typeof templateColorSchema>
export type TemplateDeliveryTime = z.infer<typeof templateDeliveryTimeSchema>
export type InvitationTemplate = z.infer<typeof invitationTemplateSchema>
