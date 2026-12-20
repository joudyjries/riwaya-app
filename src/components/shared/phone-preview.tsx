import { CalendarDays, MapPin, Music2, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { InvitationTemplate } from '@/types/template'
import { cn } from '@/lib/cn'
import { getLocalizedText } from '@/lib/localization'

interface PhonePreviewProps {
  template: InvitationTemplate
  className?: string
  compact?: boolean
  label?: string
}

export function PhonePreview({ template, className, compact = false, label }: PhonePreviewProps) {
  const { t, i18n } = useTranslation()
  const title = getLocalizedText(template.name, i18n.language).split(' / ')[0]

  return (
    <div className={cn('phone-device', compact && 'phone-device-compact', className)}>
      <div className="phone-speaker" />
      <div className="phone-screen">
        <img className="absolute inset-0 h-full w-full object-cover" src={template.gallery[0]} alt="" loading="lazy" decoding="async" />
        <div className="absolute inset-0 bg-brand-dark/55" />
        <div className="relative flex h-full flex-col items-center justify-between p-5 text-center text-ivory sm:p-7">
          <div className="flex w-full items-center justify-between text-[0.55rem] tracking-[0.2em] text-brand-champagne/85">
            <span>RIWAYA / {t(`occasions.${template.categoryIds[0]}`)}</span>
            <Sparkles aria-hidden="true" size={12} />
          </div>
          <div>
            <div className="mx-auto mb-4 grid size-9 place-items-center rounded-full border border-brand-champagne/65 bg-brand-primary/35"><Sparkles aria-hidden="true" className="text-brand-champagne" size={14} /></div>
            <p className="font-display text-4xl leading-none text-brand-champagne sm:text-5xl">{title}</p>
            <div className="mx-auto my-4 h-px w-12 bg-brand-gold" />
            <p className="text-[0.6rem] uppercase tracking-[0.2em] text-ivory/70">{label ?? t('home.heroDetails')}</p>
          </div>
          <div className="flex w-full items-center justify-center gap-3 text-[0.58rem] text-ivory/70">
            <span className="inline-flex items-center gap-1"><CalendarDays aria-hidden="true" size={11} /> 12.09.27</span>
            <span className="inline-flex items-center gap-1"><MapPin aria-hidden="true" size={11} /> RIWAYA</span>
            <Music2 aria-hidden="true" size={11} />
          </div>
        </div>
      </div>
      <div className="phone-home-indicator" />
    </div>
  )
}
