import { SITE_CURRENCY } from '@/config/currency'
import { galleryDesigns } from '@/features/templates/gallery-designs'
import { templateCatalog, templateColors } from '@/features/templates/data'
import { invitationTemplateSchema, type InvitationTemplate, type TemplateCategory } from '@/types/template'

export const galleryInvitationTemplates: InvitationTemplate[] = galleryDesigns.map((design) => invitationTemplateSchema.parse({
  id: design.id,
  slug: design.id,
  name: design.name,
  description: {
    ar: 'تصميم «' + design.name.ar + '» من مجموعة رِواية، يُجهّز بأسماء مناسبتك وتفاصيلها.',
    en: 'The ' + design.name.en + ' design from Riwaya, prepared with your occasion’s names and details.',
  },
  categoryIds: [design.category],
  styles: ['classic'],
  colors: templateColors,
  coverImage: design.image + '-720.webp',
  gallery: [design.image + '-full.webp'],
  status: 'on_demand',
  currency: SITE_CURRENCY,
  features: ['rsvp', 'countdown', 'music', 'gallery'],
  supportedLanguages: ['ar', 'en'],
  isFeatured: design.featured,
  isPublished: true,
  allowEmbed: false,
  createdAt: '2026-12-21',
  updatedAt: '2026-12-21',
}))

// Existing draft and interactive-template IDs remain resolvable.
export const creationTemplateCatalog = [...galleryInvitationTemplates, ...templateCatalog]

export function getCreationTemplates(occasion: TemplateCategory, currentTemplateId?: string) {
  const designs = galleryInvitationTemplates.filter((template) => template.categoryIds.includes(occasion))
  if (!designs.length) return templateCatalog.filter((template) => template.isPublished && template.categoryIds.includes(occasion))
  const current = templateCatalog.find((template) => template.id === currentTemplateId && template.categoryIds.includes(occasion))
  return current ? [...designs, current] : designs
}
