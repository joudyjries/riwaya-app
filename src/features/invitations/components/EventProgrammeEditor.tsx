import { Clock3, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { FieldArrayWithId, UseFormRegister } from 'react-hook-form'
import { Input, Textarea } from '@/components/ui'
import type { InvitationWizardValues } from '@/types/invitation'
import '../event-details.css'

interface EventProgrammeEditorProps {
  items: FieldArrayWithId<InvitationWizardValues, 'eventDetails.timeline'>[]
  register: UseFormRegister<InvitationWizardValues>
  onAdd: () => void
  onRemove: (index: number) => void
}

export function EventProgrammeEditor({ items, register, onAdd, onRemove }: EventProgrammeEditorProps) {
  const { t } = useTranslation()
  return (
    <section className="event-programme" aria-labelledby="event-programme-title">
      <div className="event-programme-heading"><div><p><Clock3 aria-hidden="true" size={16} />{t('wizard.eventDetails.moments')}</p><h3 id="event-programme-title">{t('wizard.fields.timeline')}</h3><span>{t('wizard.fields.timelineHint')}</span></div><button type="button" onClick={onAdd}><Plus aria-hidden="true" size={17} />{t('wizard.addTimeline')}</button></div>
      <ol className="event-programme-list">
        {items.map((item, index) => <li key={item.id}>
          <span className="event-programme-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <div className="event-programme-card">
            <div className="event-programme-card-top"><Input label={t('wizard.fields.time')} type="time" {...register(`eventDetails.timeline.${index}.time` as const)} /><button type="button" onClick={() => onRemove(index)} aria-label={t('wizard.removeTimeline')}><Trash2 aria-hidden="true" size={17} strokeWidth={1.4} /></button></div>
            <Input label={t('wizard.fields.timelineTitle')} {...register(`eventDetails.timeline.${index}.title` as const)} />
            <Textarea label={t('wizard.fields.timelineDescription')} rows={2} {...register(`eventDetails.timeline.${index}.description` as const)} />
          </div>
        </li>)}
      </ol>
      {!items.length && <p className="event-programme-empty">{t('wizard.eventDetails.noProgramme')}</p>}
    </section>
  )
}
