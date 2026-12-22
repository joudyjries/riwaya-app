import { useState } from 'react'
import { CalendarDays, Clock3, Image, MapPin, Maximize2, PencilLine } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { getLocalizedText } from '@/lib/localization'
import { ResponsiveImage } from '@/components/shared/responsive-image'
import { galleryImageSources } from '@/features/templates/image-sources'
import { safeMapLink } from '@/services/map-location.service'
import type { GalleryDesign } from '@/features/templates/gallery-designs'
import { isCoupleOccasion, type InvitationWizardValues } from '@/types/invitation'
import type { InvitationTemplate } from '@/types/template'
import { getOccasionTitle } from '../occasion-details'
import { occasionWizardConfigs, supportedFontOptions } from '../data'
import { TemplateImageDialog } from './TemplateImageDialog'
import '../gallery-invitation-preview.css'

interface GalleryInvitationPreviewProps {
  design: GalleryDesign
  template: InvitationTemplate
  values: InvitationWizardValues
  onEditDetails?: () => void
}

function formatDate(value: string, language: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return value
  const date = new Date(value + 'T12:00:00')
  if (date.getFullYear() !== Number(match[1]) || date.getMonth() + 1 !== Number(match[2]) || date.getDate() !== Number(match[3])) return value
  return new Intl.DateTimeFormat(language, { year: 'numeric', month: 'long', day: 'numeric', calendar: 'gregory' }).format(date)
}

function formatTime(value: string, language: string) {
  const match = value.match(/^(\d{2}):(\d{2})(?::\d{2})?$/)
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return value
  return new Intl.DateTimeFormat(language, { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, Number(match[1]), Number(match[2])))
}

export function GalleryInvitationPreview({ design, template, values, onEditDetails }: GalleryInvitationPreviewProps) {
  const { t, i18n } = useTranslation()
  const [imageOpen, setImageOpen] = useState(false)
  const language = i18n.language === 'en' ? 'en' : 'ar'
  const details = values.eventDetails
  const missing = t('wizard.imagePreview.notSet')
  const color = template.colors.find((item) => item.id === values.theme.colorId) ?? template.colors[0]
  const font = supportedFontOptions.find((item) => item.id === values.theme.fontId) ?? supportedFontOptions[0]
  const couple = isCoupleOccasion(values.occasionId)
  const legacyNames = couple && !details.groomName?.trim() && !details.brideName?.trim() ? details.hostNames.trim() : ''
  const singleLabel = ({ birth: 'wizard.eventDetails.babyName', opening: 'wizard.eventDetails.organisationName', conference: 'wizard.eventDetails.organiserName', special: 'wizard.eventDetails.hostName' } as Record<string, string>)[values.occasionId] ?? occasionWizardConfigs[values.occasionId].hostLabelKey
  const programme = details.timeline.filter((item) => item.title.trim() || item.time.trim() || item.description.trim())
  const name = getLocalizedText(design.name, language)

  return (
    <div className="wizard-image-preview">
      <figure className="wizard-design-preview" data-preview-design={design.id}>
        <div className="wizard-design-preview-meta"><span>{t('designGallery.categories.' + design.category)}</span><span dir="ltr">{design.reference}</span></div>
        <button className="wizard-design-preview-image" type="button" onClick={() => setImageOpen(true)} aria-label={t('wizard.imagePreview.enlarge', { name })}>
          <ResponsiveImage {...galleryImageSources(design, 'preview')} sizes="(min-width: 1024px) 360px, 72vw" width={design.width} height={design.height} alt={name} />
          <span><Maximize2 aria-hidden="true" size={14} />{t('wizard.imagePreview.viewImage')}</span>
        </button>
        <figcaption><Image aria-hidden="true" size={14} />{t('wizard.imagePreview.originalImage')}</figcaption>
      </figure>

      <section className="wizard-event-summary" aria-labelledby="wizard-event-summary-title">
        <header><span>{getOccasionTitle(values.occasionId, language)}</span><p><span aria-hidden="true" />{t('wizard.imagePreview.updates')}</p></header>
        <h3 id="wizard-event-summary-title">{t('wizard.imagePreview.detailsTitle')}</h3>
        <dl className={'wizard-summary-names' + (couple && !legacyNames ? ' is-couple' : '')}>
          {couple && !legacyNames ? <>
            <div><dt>{t('wizard.eventDetails.groomName')}</dt><dd data-summary="groomName" data-empty={!details.groomName?.trim()}>{details.groomName?.trim() || missing}</dd></div>
            <div><dt>{t('wizard.eventDetails.brideName')}</dt><dd data-summary="brideName" data-empty={!details.brideName?.trim()}>{details.brideName?.trim() || missing}</dd></div>
          </> : <div><dt>{t(legacyNames ? 'wizard.eventDetails.coupleNames' : singleLabel)}</dt><dd data-summary="hostName" data-empty={!(legacyNames || details.hostName?.trim() || details.hostNames.trim())}>{legacyNames || details.hostName?.trim() || details.hostNames.trim() || missing}</dd></div>}
        </dl>
        <dl className="wizard-summary-facts">
          <div><dt><CalendarDays aria-hidden="true" size={16} />{t('wizard.fields.date')}</dt><dd data-summary="date" data-empty={!details.date}>{details.date ? <time dateTime={details.date}>{formatDate(details.date, language)}</time> : missing}</dd></div>
          <div><dt><Clock3 aria-hidden="true" size={16} />{t('wizard.fields.time')}</dt><dd data-summary="time" data-empty={!details.time}>{details.time ? <time dateTime={details.time}>{formatTime(details.time, language)}</time> : missing}</dd></div>
          <div><dt><MapPin aria-hidden="true" size={16} />{t('wizard.fields.venue')}</dt><dd data-summary="venue" data-empty={!details.venue.trim()}>{details.venue.trim() || missing}</dd></div>
          {details.address.trim() && <div><dt>{t('wizard.fields.address')}</dt><dd data-summary="address">{details.address.trim()}</dd></div>}
        </dl>
        {(details.mapUrl || details.venue.trim() || details.address.trim()) && <a className="wizard-summary-map" href={safeMapLink(details.mapUrl, details.venue, details.address)} target="_blank" rel="noopener noreferrer"><MapPin aria-hidden="true" size={15} />{t('wizard.eventDetails.openLocation')}</a>}
        {details.invitationText.trim() && <div className="wizard-summary-copy"><h4>{t('wizard.fields.invitationText')}</h4><p data-summary="invitationText">{details.invitationText.trim()}</p></div>}
        {details.guestNotes.trim() && <div className="wizard-summary-copy"><h4>{t('wizard.fields.guestNotes')}</h4><p data-summary="guestNotes">{details.guestNotes.trim()}</p></div>}
        {programme.length > 0 && <div className="wizard-summary-programme"><h4>{t('wizard.fields.timeline')}</h4><ol>{programme.map((item, index) => <li key={item.id}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><div>{item.time && <time dateTime={item.time}>{formatTime(item.time, language)}</time>}{item.title && <strong>{item.title}</strong>}{item.description && <p>{item.description}</p>}</div></li>)}</ol></div>}
        <details className="wizard-summary-preferences">
          <summary>{t('wizard.imagePreview.preferences')}</summary>
          <dl><div><dt>{t('wizard.colorTitle')}</dt><dd><span className="wizard-summary-swatch" style={{ backgroundColor: color.hex }} />{t(color.labelKey)}</dd></div><div><dt>{t('wizard.fontTitle')}</dt><dd>{t(font.labelKey)}</dd></div><div><dt>{t('wizard.languageTitle')}</dt><dd>{t(values.theme.language === 'ar' ? 'common.arabic' : 'common.english')}</dd></div></dl>
        </details>
        {onEditDetails && <button className="wizard-summary-edit" type="button" onClick={onEditDetails}><PencilLine aria-hidden="true" size={16} />{t('wizard.imagePreview.editDetails')}</button>}
      </section>
      {imageOpen && <TemplateImageDialog design={design} onClose={() => setImageOpen(false)} />}
    </div>
  )
}

