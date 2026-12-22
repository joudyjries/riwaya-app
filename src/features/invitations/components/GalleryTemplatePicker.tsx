import { Check } from 'lucide-react'
import { ResponsiveImage } from '@/components/shared/responsive-image'
import { galleryImageSources } from '@/features/templates/image-sources'
import { useTranslation } from 'react-i18next'

import { designCategories, galleryDesigns } from '@/features/templates/gallery-designs'
import { templateCategories } from '@/features/templates/data'
import { getLocalizedText } from '@/lib/localization'
import type { InvitationTemplate, TemplateCategory } from '@/types/template'
import '../gallery-template-picker.css'

interface GalleryTemplatePickerProps {
  occasion: TemplateCategory
  selectedId: string
  templates: InvitationTemplate[]
  onOccasionChange: (occasion: TemplateCategory) => void
  onTemplateChange: (id: string) => void
}

export function GalleryTemplatePicker({ occasion, selectedId, templates, onOccasionChange, onTemplateChange }: GalleryTemplatePickerProps) {
  const { t, i18n } = useTranslation()
  const categories: Array<{ id: TemplateCategory; labelKey: string }> = designCategories.map((id) => ({ id, labelKey: 'designGallery.categories.' + id }))
  const legacyCategory = templateCategories.find((item) => item.id === occasion && !categories.some((category) => category.id === occasion))
  if (legacyCategory) categories.push(legacyCategory)

  return (
    <div className="wizard-design-picker">
      <h3>{t('wizard.occasionPicker')}</h3>
      <div className="wizard-design-occasions" role="group" aria-label={t('wizard.occasionPicker')}>
        {categories.map((category) => <button key={category.id} type="button" data-occasion={category.id} aria-pressed={occasion === category.id} onClick={() => onOccasionChange(category.id)}>{t(category.labelKey)}</button>)}
      </div>
      <div className="wizard-design-list">
        <div className="wizard-design-list-heading"><h3>{t('wizard.templatePicker')}</h3><span role="status" aria-live="polite">{t('wizard.templateCount', { count: templates.length })}</span></div>
        <div className="wizard-design-grid" role="group" aria-label={t('wizard.templatePicker')}>
          {templates.map((template) => {
            const design = galleryDesigns.find((item) => item.id === template.id)
            const selected = template.id === selectedId
            const name = getLocalizedText(template.name, i18n.language)
            return (
              <button className="wizard-design-card" key={template.id} type="button" data-design-id={template.id} onClick={() => onTemplateChange(template.id)} aria-pressed={selected} aria-label={name}>
                <span className="wizard-design-art">
                  <ResponsiveImage {...(design ? galleryImageSources(design) : { src: template.coverImage })} sizes="(min-width: 1024px) 300px, (min-width: 640px) 40vw, 42vw" width={design?.width ?? 900} height={design?.height ?? 1700} alt={name} />
                  {selected && <span className="wizard-design-check" aria-hidden="true"><Check size={17} strokeWidth={1.6} /></span>}
                </span>
                <span className="wizard-design-caption"><span>{design ? t('designGallery.categories.' + design.category) : t('occasions.' + template.categoryIds[0])}</span><strong>{name}</strong></span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
