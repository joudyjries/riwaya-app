import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface WizardProgressProps {
  currentStep: number
  onSelect: (step: number) => void
}

const steps = [1, 2, 3, 4, 5, 6]

export function WizardProgress({ currentStep, onSelect }: WizardProgressProps) {
  const { t } = useTranslation()

  return (
    <nav aria-label={t('wizard.progressLabel')}>
      <ol className="grid grid-cols-6 gap-1 sm:gap-2">
        {steps.map((step) => {
          const complete = step < currentStep
          const active = step === currentStep
          return (
            <li key={step}>
              <button
                className={`group flex w-full flex-col items-center gap-2 text-center text-[0.68rem] font-bold transition-colors ${active ? 'text-heading' : complete ? 'text-muted' : 'text-muted'}`}
                type="button"
                onClick={() => step <= currentStep && onSelect(step)}
                disabled={step > currentStep}
                aria-current={active ? 'step' : undefined}
              >
                <span className={`grid size-8 place-items-center rounded-full border text-xs transition-colors sm:size-9 ${active ? 'border-brand-champagne bg-brand-champagne text-brand-primary shadow-sm' : complete ? 'border-brand-gold bg-brand-champagne/25 text-brand-champagne' : 'border-divider bg-surface text-muted'}`}>
                  {complete ? <Check aria-hidden="true" size={14} /> : step}
                </span>
                <span className="hidden max-w-20 leading-4 sm:block">{t(`wizard.steps.step${step}`)}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
