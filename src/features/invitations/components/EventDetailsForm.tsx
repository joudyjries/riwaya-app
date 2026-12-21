import { useRef, useState } from 'react'
import { CalendarClock, MapPin, PencilLine, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form'
import { Input, Textarea } from '@/components/ui'
import { isCoupleOccasion, type InvitationWizardValues } from '@/types/invitation'
import { getOccasionTitle } from '../occasion-details'
import { makeMapUrl, safeMapLink, type PlaceLocation } from '@/services/map-location.service'
import { MapLocationDialog } from './MapLocationDialog'
import '../event-details.css'

interface EventDetailsFormProps {
  values: InvitationWizardValues
  register: UseFormRegister<InvitationWizardValues>
  setValue: UseFormSetValue<InvitationWizardValues>
  errors: FieldErrors<InvitationWizardValues>
  hostLabelKey: string
  legacyNames: string
  showGuestNotes: boolean
}

export function EventDetailsForm({ values, register, setValue, errors, hostLabelKey, legacyNames, showGuestNotes }: EventDetailsFormProps) {
  const { t, i18n } = useTranslation()
  const [mapOpen, setMapOpen] = useState(false)
  const venueInput = useRef<HTMLInputElement | null>(null)
  const venueField = register('eventDetails.venue')
  const details = values.eventDetails
  const couple = isCoupleOccasion(values.occasionId)
  const dateTime = details.date && details.time ? details.date + 'T' + details.time.slice(0, 5) : ''
  const error = (key: keyof typeof details) => errors.eventDetails?.[key]?.message as string | undefined
  const singleLabel = ({ birth: 'wizard.eventDetails.babyName', opening: 'wizard.eventDetails.organisationName', conference: 'wizard.eventDetails.organiserName', special: 'wizard.eventDetails.hostName' } as Record<string, string>)[values.occasionId] ?? hostLabelKey

  function chooseLocation(place: PlaceLocation) {
    setValue('eventDetails.venue', place.name || t('wizard.eventDetails.selectedLocation'), { shouldDirty: true, shouldValidate: true })
    setValue('eventDetails.address', place.address, { shouldDirty: true, shouldValidate: true })
    setValue('eventDetails.mapUrl', makeMapUrl(place), { shouldDirty: true, shouldValidate: true })
    setMapOpen(false)
  }

  return (
    <div className="event-details-form">
      <span className="event-details-occasion">{getOccasionTitle(values.occasionId, i18n.language === 'en' ? 'en' : 'ar')}</span>
      <section className="event-details-block">
        <h3><Users aria-hidden="true" size={18} />{t(couple ? 'wizard.eventDetails.coupleNames' : 'wizard.eventDetails.personDetails')}</h3>
        {couple ? <>
          {legacyNames && (!details.groomName || !details.brideName) && <p className="event-details-help">{t('wizard.eventDetails.savedNames', { names: legacyNames })}</p>}
          <div className="event-details-names"><Input label={t('wizard.eventDetails.groomName')} autoComplete="off" error={error('groomName')} {...register('eventDetails.groomName')} /><Input label={t('wizard.eventDetails.brideName')} autoComplete="off" error={error('brideName')} {...register('eventDetails.brideName')} /></div>
        </> : <Input label={t(singleLabel)} error={error('hostName') || error('hostNames')} {...register('eventDetails.hostName')} />}
      </section>
      <section className="event-details-block event-details-datetime">
        <h3><CalendarClock aria-hidden="true" size={18} />{t('wizard.eventDetails.when')}</h3>
        <Input label={t('wizard.eventDetails.dateTime')} name="eventDetails.dateTime" type="datetime-local" value={dateTime} dir="ltr" step={60} error={error('date') || error('time')} onChange={(event) => {
          const [date, time] = event.target.value.split('T')
          setValue('eventDetails.date', date ?? '', { shouldDirty: true })
          setValue('eventDetails.time', time?.slice(0, 5) ?? '', { shouldDirty: true })
        }} />
      </section>
      <section className="event-details-block">
        <h3><MapPin aria-hidden="true" size={18} />{t('wizard.eventDetails.where')}</h3>
        <div className="event-details-map-actions"><button className="button button-gold" type="button" onClick={() => setMapOpen(true)}><MapPin aria-hidden="true" size={17} />{t('wizard.eventDetails.chooseLocation')}</button><button type="button" className="event-details-manual" onClick={() => venueInput.current?.focus()}><PencilLine aria-hidden="true" size={15} />{t('wizard.eventDetails.writeManually')}</button></div>
        <div className="event-details-location-fields">
          <Input label={t('wizard.fields.venue')} error={error('venue')} {...venueField} ref={(element) => { venueField.ref(element); venueInput.current = element }} />
          <Textarea label={t('wizard.fields.address')} rows={2} error={error('address')} {...register('eventDetails.address')} />
        </div>
        {(details.mapUrl || details.venue || details.address) && <a className="event-details-location-link" href={safeMapLink(details.mapUrl, details.venue, details.address)} target="_blank" rel="noopener noreferrer"><MapPin aria-hidden="true" size={15} />{t('wizard.eventDetails.openLocation')}</a>}
        <details className="event-details-map-link"><summary>{t('wizard.eventDetails.pasteMapLink')}</summary><Input label={t('wizard.fields.mapUrl')} type="url" dir="ltr" error={error('mapUrl')} {...register('eventDetails.mapUrl')} /></details>
      </section>
      <section className="event-details-block">
        <h3><PencilLine aria-hidden="true" size={18} />{t('wizard.fields.invitationText')}</h3>
        <Textarea aria-label={t('wizard.fields.invitationText')} rows={4} error={error('invitationText')} {...register('eventDetails.invitationText')} />
        {showGuestNotes && <Textarea className="event-details-guest-notes" label={t('wizard.fields.guestNotes')} rows={2} {...register('eventDetails.guestNotes')} />}
      </section>
      {mapOpen && <MapLocationDialog venue={details.venue} address={details.address} mapUrl={details.mapUrl} onChoose={chooseLocation} onClose={() => setMapOpen(false)} />}
    </div>
  )
}
