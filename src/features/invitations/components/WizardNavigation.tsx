import { useLayoutEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui'
import '../wizard-navigation.css'

interface WizardNavigationProps {
  step: number
  submitting?: boolean
  onBack: () => void
  onNext: () => void
  onSubmit: () => void
}

export function WizardNavigation({ step, submitting = false, onBack, onNext, onSubmit }: WizardNavigationProps) {
  const { t } = useTranslation()
  const navigation = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const element = navigation.current
    if (!element) return
    const root = document.documentElement
    const viewport = window.visualViewport
    const previousHeight = root.style.getPropertyValue('--wizard-navigation-height')
    const previousNavigation = root.dataset.wizardNavigation
    const previousKeyboard = root.dataset.wizardKeyboard
    let frame = 0
    let restingHeight = window.innerHeight
    let restingWidth = window.innerWidth

    const update = () => {
      frame = 0
      const height = Math.ceil(element.getBoundingClientRect().height) + 'px'
      if (root.style.getPropertyValue('--wizard-navigation-height') !== height) root.style.setProperty('--wizard-navigation-height', height)
      const active = document.activeElement
      const typing = active instanceof HTMLTextAreaElement
        || active instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit', 'range', 'color', 'file', 'hidden'].includes(active.type)
        || active instanceof HTMLElement && active.isContentEditable
      if (!typing || Math.abs(window.innerWidth - restingWidth) > 48) {
        restingHeight = window.innerHeight
        restingWidth = window.innerWidth
      }
      const lostHeight = Math.max(window.innerHeight - (viewport?.height ?? window.innerHeight), restingHeight - window.innerHeight)
      const keyboard = typing && (viewport?.scale ?? 1) <= 1.05 && lostHeight > 150
      if (keyboard) root.dataset.wizardKeyboard = 'true'
      else delete root.dataset.wizardKeyboard
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    root.dataset.wizardNavigation = 'true'
    const resize = new ResizeObserver(schedule)
    resize.observe(element)
    window.addEventListener('resize', schedule)
    viewport?.addEventListener('resize', schedule)
    viewport?.addEventListener('scroll', schedule)
    document.addEventListener('focusin', schedule)
    document.addEventListener('focusout', schedule)
    update()

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      window.removeEventListener('resize', schedule)
      viewport?.removeEventListener('resize', schedule)
      viewport?.removeEventListener('scroll', schedule)
      document.removeEventListener('focusin', schedule)
      document.removeEventListener('focusout', schedule)
      if (previousHeight) root.style.setProperty('--wizard-navigation-height', previousHeight)
      else root.style.removeProperty('--wizard-navigation-height')
      if (previousNavigation === undefined) delete root.dataset.wizardNavigation
      else root.dataset.wizardNavigation = previousNavigation
      if (previousKeyboard === undefined) delete root.dataset.wizardKeyboard
      else root.dataset.wizardKeyboard = previousKeyboard
    }
  }, [])

  return (
    <nav ref={navigation} className="wizard-navigation" aria-label={t('wizard.navigationLabel')} aria-describedby="wizard-navigation-step" data-step={step}>
      <p className="sr-only" id="wizard-navigation-step">{t('wizard.stepStatus', { current: step, total: 6, title: t('wizard.steps.step' + step) })}</p>
      <div className="wizard-navigation-panel">
        <Button className="wizard-navigation-back" variant="outline" type="button" onClick={onBack} aria-label={step === 1 ? t('wizard.backToTemplates') : undefined}>
          <ArrowLeft className="wizard-navigation-direction" aria-hidden="true" size={17} />
          <span>{step === 1 ? t('wizard.backShort') : t('wizard.previous')}</span>
        </Button>
        <Button className="wizard-navigation-next" variant="gold" type="button" loading={step === 6 && submitting} disabled={submitting} onClick={step < 6 ? onNext : onSubmit}>
          <span>{t(step < 6 ? 'wizard.next' : 'wizard.submitTrial')}</span>
          {step < 6 ? <ArrowRight className="wizard-navigation-direction" aria-hidden="true" size={18} /> : <Check aria-hidden="true" size={18} />}
        </Button>
      </div>
    </nav>
  )
}

