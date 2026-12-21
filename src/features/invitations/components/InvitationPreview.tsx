import { CalendarDays, Check, Clock3, MapPin, Music2, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { getLocalizedText } from '@/lib/localization'
import { cn } from '@/lib/cn'
import type { InvitationWizardValues, TemplateConfiguration } from '@/types/invitation'
import type { InvitationTemplate } from '@/types/template'
import { galleryDesigns } from '@/features/templates/gallery-designs'
import { supportedFontOptions } from '../data'
import '../gallery-template-picker.css'

export type PreviewDevice = 'mobile' | 'tablet' | 'desktop'

interface InvitationPreviewProps {
  template: InvitationTemplate
  configuration: TemplateConfiguration
  values: InvitationWizardValues
  device: PreviewDevice
}

export function InvitationPreview({ template, configuration, values, device }: InvitationPreviewProps) {
  const { t, i18n } = useTranslation()
  const color = template.colors.find((item) => item.id === values.theme.colorId) ?? template.colors[0]
  const font = supportedFontOptions.find((item) => item.id === values.theme.fontId) ?? supportedFontOptions[0]
  const title = values.eventDetails.title || getLocalizedText(template.name, i18n.language)
  const hostNames = values.eventDetails.hostNames || t('wizard.preview.hostPlaceholder')
  const mediaImages = values.media.filter((asset) => asset.kind === 'image')
  const enabled = (feature: string) => values.features.enabled.includes(feature as InvitationWizardValues['features']['enabled'][number])
  const orderedSections = [...values.sections].filter((section) => section.visible).sort((first, second) => first.order - second.order)
  const design = galleryDesigns.find((item) => item.id === template.id)

  if (design) {
    return (
      <figure className="wizard-design-preview" data-preview-design={design.id}>
        <div><span>{t('designGallery.categories.' + design.category)}</span><span dir="ltr">{design.reference}</span></div>
        <img src={design.image + '-720.webp'} srcSet={design.image + '-720.webp 720w, ' + design.image + '-full.webp ' + design.width + 'w'} sizes="(min-width: 1024px) 480px, 85vw" width={design.width} height={design.height} alt={getLocalizedText(design.name, i18n.language)} decoding="async" />
      </figure>
    )
  }

  if (configuration.previewMode === 'concept') {
    return (
      <div className="rounded-panel border border-brand-champagne/40 bg-brand-primary p-4 text-ivory sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3"><span className="eyebrow">{t('wizard.preview.conceptBadge')}</span><span className="text-xs text-ivory/50">{t('wizard.preview.byRequest')}</span></div>
        <div className="grid grid-cols-2 gap-3">{template.gallery.map((image) => <img key={image} className="aspect-[0.72] w-full rounded-card object-cover" src={image} alt="" loading="lazy" decoding="async" />)}</div>
        <p className="mt-4 text-sm leading-7 text-ivory/60">{t('wizard.preview.conceptDescription')}</p>
      </div>
    )
  }

  return (
    <div className="flex justify-center rounded-panel border border-brand-champagne/40 bg-brand-primary p-4 shadow-lift sm:p-6">
      <div className={cn('invitation-preview', `invitation-preview-${device}`)} style={{ backgroundColor: color.hex, fontFamily: values.theme.language === 'ar' ? '"Marhey", sans-serif' : font.family }}>
        <img className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-multiply" src={mediaImages[0]?.url ?? template.coverImage} alt="" />
        <div className="absolute inset-0 bg-brand-dark/50" />
        <div className="relative flex min-h-full flex-col gap-6 p-5 text-center text-ivory sm:p-7">
          <div className="flex items-center justify-between text-[0.58rem] tracking-[0.16em] text-brand-champagne/80"><span>RIWAYA / {t(`occasions.${template.categoryIds[0]}`)}</span><Sparkles aria-hidden="true" size={13} /></div>
          {orderedSections.map((section) => {
            if (section.id === 'cover') return <div key={section.id} className="my-auto"><span className="mx-auto grid size-11 place-items-center rounded-full border border-brand-champagne/60 bg-brand-primary/30"><Sparkles aria-hidden="true" size={17} /></span><p className="mt-5 font-display text-4xl leading-none text-brand-champagne sm:text-5xl">{title.split(' / ')[0]}</p><div className="mx-auto my-4 h-px w-14 bg-brand-gold" /><p className="text-sm text-ivory/70">{hostNames}</p><p className="mt-2 text-[0.62rem] uppercase tracking-[0.16em] text-ivory/55">{t('wizard.preview.localBadge')}</p></div>
            if (section.id === 'details') return <div key={section.id} className="grid gap-3 rounded-card border border-ivory/15 bg-brand-dark/30 p-4 text-start text-sm"><div className="flex items-center gap-2"><CalendarDays className="text-brand-champagne" size={15} />{values.eventDetails.date || t('wizard.preview.datePlaceholder')}</div><div className="flex items-center gap-2"><Clock3 className="text-brand-champagne" size={15} />{values.eventDetails.time || t('wizard.preview.timePlaceholder')}</div><div className="flex items-center gap-2"><MapPin className="text-brand-champagne" size={15} />{values.eventDetails.venue || t('wizard.preview.venuePlaceholder')}</div></div>
            if (section.id === 'story' && values.eventDetails.invitationText) return <p key={section.id} className="text-sm leading-7 text-ivory/75">{values.eventDetails.invitationText}</p>
            if (section.id === 'timeline' && values.eventDetails.timeline.some((item) => item.title)) return <div key={section.id} className="space-y-2 text-start">{values.eventDetails.timeline.filter((item) => item.title).slice(0, 3).map((item) => <div key={item.id} className="flex gap-3 border-s-2 border-brand-gold/60 ps-3"><span className="text-xs text-brand-champagne">{item.time}</span><span className="text-sm">{item.title}</span></div>)}</div>
            if (section.id === 'gallery' && (mediaImages.length > 0 || enabled('photo_gallery'))) return <div key={section.id} className="grid grid-cols-3 gap-2">{(mediaImages.length ? mediaImages : template.gallery.map((url, index) => ({ id: `template-image-${index}`, url }))).slice(0, 3).map((image) => <img key={image.id} className="aspect-square w-full rounded-md object-cover" src={image.url} alt="" />)}</div>
            if (section.id === 'rsvp' && enabled('rsvp')) return <div key={section.id} className="rounded-full border border-brand-champagne/60 px-4 py-2 text-sm text-brand-champagne"><Check className="me-2 inline" size={14} />{values.theme.customTexts.rsvpLabel || t('wizard.preview.rsvp')}</div>
            if (section.id === 'location' && enabled('location_map')) return <div key={section.id} className="flex items-center justify-center gap-2 text-xs text-ivory/65"><MapPin className="text-brand-champagne" size={14} />{values.eventDetails.address || values.eventDetails.venue || t('wizard.preview.location')}</div>
            if (section.id === 'footer') return <div key={section.id} className="mt-auto flex items-center justify-center gap-3 text-[0.62rem] text-ivory/55">{enabled('music_player') && <Music2 aria-hidden="true" size={13} />}{values.theme.customTexts.footerNote || t('wizard.preview.footer')}</div>
            return null
          })}
        </div>
      </div>
    </div>
  )
}
