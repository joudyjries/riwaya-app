import { formatMoney } from '@/config/currency'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { InvitationFeature, InvitationPackage } from '@/types/invitation'
import { invitationFeatureCatalog } from '../data'

interface InvitationFeaturePickerProps {
  enabledFeatures: InvitationFeature[]
  selectedPackage: InvitationPackage
  onToggle: (feature: InvitationFeature) => void
}

export function InvitationFeaturePicker({ enabledFeatures, selectedPackage, onToggle }: InvitationFeaturePickerProps) {
  const { t, i18n } = useTranslation()

  return (
    <div className="mt-8 grid gap-3 sm:grid-cols-2" role="group" aria-label={t('wizard.featuresTitle')}>
      {invitationFeatureCatalog.map((feature) => {
        const active = enabledFeatures.includes(feature.id)
        const included = !feature.price || selectedPackage.includedFeatures.includes(feature.id)

        return (
          <button
            key={feature.id}
            className={`rounded-card border p-4 text-start transition ${active ? 'border-brand-champagne bg-brand-primary text-ivory shadow-card' : 'border-divider bg-surface hover:border-brand-champagne/60'}`}
            type="button"
            data-feature-id={feature.id}
            onClick={() => onToggle(feature.id)}
            aria-pressed={active}
          >
            <span className="flex items-start gap-3">
              <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full ${active ? 'bg-brand-champagne text-brand-primary' : 'bg-brand-champagne/25 text-brand-champagne'}`}>
                {active ? <Check aria-hidden="true" size={14} /> : <span className="size-2 rounded-full bg-current" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                  <span className="text-sm font-bold">{t(feature.labelKey)}</span>
                  <span className="text-xs font-bold opacity-60">{included ? t('wizard.included') : `+${formatMoney(feature.price, i18n.language)}`}</span>
                </span>
                <span className="mt-1 block text-xs leading-5 opacity-65">{t(feature.descriptionKey)}</span>
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
