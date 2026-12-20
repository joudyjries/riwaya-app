import { useTranslation } from 'react-i18next'

import { siteConfig } from '@/config/site'
import { SocialIcon } from './social-icon'

export function WhatsAppButton() {
  const { t } = useTranslation()
  const separator = siteConfig.whatsappUrl.includes('?') ? '&' : '?'
  const href = `${siteConfig.whatsappUrl}${separator}text=${encodeURIComponent(t('contact.whatsappMessage'))}`

  return (
    <a className="whatsapp-float" href={href} target="_blank" rel="noreferrer" aria-label={t('contact.whatsapp')}>
      <SocialIcon name="whatsapp" size={20} />
      <span className="hidden sm:inline">{t('contact.whatsapp')}</span>
    </a>
  )
}
