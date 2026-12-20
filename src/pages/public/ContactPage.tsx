import { type FormEvent } from 'react'
import { ArrowUpLeft, Mail, MessageCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import { Button, Input, Textarea } from '@/components/ui'
import { SectionHeading, SeoMeta } from '@/components/shared'
import { siteConfig } from '@/config/site'
import { createInquiryMailto } from '@/services/inquiries.service'

export default function ContactPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const requestedTemplate = searchParams.get('template')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    window.location.href = createInquiryMailto(
      {
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
        message: String(formData.get('message') ?? ''),
      },
      `${t('brand.name')} / ${t('navigation.contact')}`,
    )
  }

  return (
    <>
      <SeoMeta title={t('navigation.contact')} description={t('contact.description')} />
      <section className="page-shell">
        <div className="container-shell">
          <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:items-start lg:gap-20">
            <div>
              <SectionHeading eyebrow={t('contact.eyebrow')} title={t('contact.title')} description={t('contact.description')} />
              <div className="mt-10 space-y-4">
                <a className="flex items-center gap-4 rounded-card border border-divider bg-surface p-4 text-sm text-muted transition-colors hover:border-brand-champagne" href="mailto:hello@riwaya.example">
                  <span className="grid size-10 place-items-center rounded-full bg-brand-champagne/25 text-content"><Mail aria-hidden="true" size={17} /></span>
                  <span><span className="block text-xs font-bold text-muted">{t('contact.emailUs')}</span>hello@riwaya.example</span>
                </a>
                <a className="flex items-center gap-4 rounded-card border border-divider bg-surface p-4 text-sm text-muted transition-colors hover:border-brand-champagne" href={`${siteConfig.whatsappUrl}?text=${encodeURIComponent(t('contact.whatsappMessage'))}`} target="_blank" rel="noreferrer">
                  <span className="grid size-10 place-items-center rounded-full bg-brand-champagne/25 text-content"><MessageCircle aria-hidden="true" size={17} /></span>
                  <span><span className="block text-xs font-bold text-muted">{t('contact.whatsapp')}</span>{t('contact.responseTime')}</span>
                  <ArrowUpLeft aria-hidden="true" className="ms-auto" size={16} />
                </a>
              </div>
            </div>
            <div className="rounded-panel border border-divider bg-surface p-5 shadow-card sm:p-8">
              <form className="space-y-5" onSubmit={handleSubmit}>
                <Input required label={t('contact.nameLabel')} name="name" placeholder={t('contact.namePlaceholder')} />
                <Input required type="email" label={t('contact.emailLabel')} name="email" placeholder={t('contact.emailPlaceholder')} dir="ltr" />
                <Textarea required label={t('contact.messageLabel')} name="message" defaultValue={requestedTemplate ? `${t('contact.templateRequestPrefix')} ${requestedTemplate}\n\n` : undefined} placeholder={t('contact.messagePlaceholder')} />
                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center"><Button className="w-full sm:w-auto" type="submit" trailingIcon={<ArrowUpLeft aria-hidden="true" size={16} />}>{t('contact.submit')}</Button><span className="text-xs text-muted">{t('contact.submitHint')}</span></div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
