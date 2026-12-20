import { FileText, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { SectionHeading, SeoMeta } from '@/components/shared'

interface LegalPageProps {
  type: 'privacy' | 'terms'
}

export function LegalPage({ type }: LegalPageProps) {
  const { t } = useTranslation()
  const isPrivacy = type === 'privacy'
  const title = t(isPrivacy ? 'legal.privacyTitle' : 'legal.termsTitle')
  const description = t(isPrivacy ? 'legal.privacyDescription' : 'legal.termsDescription')
  const intro = t(isPrivacy ? 'legal.introPrivacy' : 'legal.introTerms')

  return (
    <>
      <SeoMeta title={title} description={description} />
      <section className="page-shell">
        <div className="container-shell">
          <div className="grid gap-12 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
            <div>
              <span className="grid size-14 place-items-center rounded-full bg-brand-champagne/25 text-content">{isPrivacy ? <ShieldCheck aria-hidden="true" size={24} /> : <FileText aria-hidden="true" size={24} />}</span>
              <SectionHeading eyebrow={t('brand.tagline')} title={title} description={description} />
              <p className="mt-7 text-xs font-bold text-muted">{t('legal.lastUpdated')}</p>
            </div>
            <div className="space-y-5">
              <article className="surface-card p-6 sm:p-8"><h2 className="font-display text-3xl text-heading">{t('legal.introTitle')}</h2><p className="mt-4 text-sm leading-8 text-muted">{intro}</p></article>
              <article className="surface-card p-6 sm:p-8"><h2 className="font-display text-3xl text-heading">{t('legal.dataTitle')}</h2><p className="mt-4 text-sm leading-8 text-muted">{t('legal.dataDescription')}</p></article>
              <article className="surface-card p-6 sm:p-8"><h2 className="font-display text-3xl text-heading">{t('legal.usageTitle')}</h2><p className="mt-4 text-sm leading-8 text-muted">{t('legal.usageDescription')}</p></article>
              <article className="surface-card p-6 sm:p-8"><h2 className="font-display text-3xl text-heading">{t('legal.rightsTitle')}</h2><p className="mt-4 text-sm leading-8 text-muted">{t('legal.rightsDescription')}</p></article>
              <article className="rounded-card border border-brand-champagne bg-brand-champagne/15 p-6 sm:p-8"><h2 className="font-display text-3xl text-heading">{t('legal.contactTitle')}</h2><p className="mt-4 text-sm leading-8 text-muted">{t('legal.contactDescription')}</p></article>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
