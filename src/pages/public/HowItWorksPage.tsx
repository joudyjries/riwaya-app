import { ArrowUpLeft, Check, Eye, Share2, Sparkles } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { marketingContent } from '@/features/marketing/data'
import { getMarketingContent } from '@/services/marketing.service'
import { AnimatedSection, MarketingIcon, PhonePreview, SectionHeading, SeoMeta } from '@/components/shared'
import { templateCatalog } from '@/features/templates/data'

export default function HowItWorksPage() {
  const { t } = useTranslation()
  const { data: content = marketingContent } = useQuery({ queryKey: ['marketing-content'], queryFn: getMarketingContent, initialData: marketingContent })
  const template = templateCatalog.find((item) => item.status === 'ready') ?? templateCatalog[0]

  return (
    <>
      <SeoMeta title={t('navigation.howItWorks')} description={t('howItWorks.description')} />
      <section className="riwaya-dark-section relative overflow-hidden border-b border-brand-champagne/15 bg-brand-primary/35 py-20 text-ivory lg:py-28">
        <div className="editorial-grid absolute inset-0 opacity-60" />
        <div className="container-shell relative grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <p className="eyebrow">{t('howItWorks.eyebrow')}</p>
            <h1 className="mt-5 max-w-2xl font-display text-6xl leading-[0.9] tracking-[-0.05em] text-ivory sm:text-7xl">{t('howItWorks.title')}</h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-ivory/65">{t('howItWorks.description')}</p>
            <Link className="button button-gold mt-8" to="/templates">{t('howItWorks.cta')}<ArrowUpLeft aria-hidden="true" size={16} /></Link>
          </div>
          <div className="relative mx-auto flex w-full max-w-[34rem] items-center justify-center gap-3 sm:gap-6">
            <div className="absolute inset-x-7 top-6 bottom-6 rounded-[3rem] border border-brand-champagne/15" />
            <div className="relative -rotate-[7deg] opacity-60"><PhonePreview template={templateCatalog[1]} compact /></div>
            <div className="relative z-10 rotate-[3deg]"><PhonePreview template={template} /></div>
          </div>
        </div>
      </section>

      <AnimatedSection className="section-shell bg-canvas">
        <div className="container-shell">
          <div className="mx-auto max-w-3xl divide-y divide-divider border-y border-divider">
            {[
              { title: t('howItWorks.stepOneTitle'), description: t('howItWorks.stepOneDescription'), icon: Sparkles, number: '01' },
              { title: t('howItWorks.stepTwoTitle'), description: t('howItWorks.stepTwoDescription'), icon: Check, number: '02' },
              { title: t('howItWorks.stepThreeTitle'), description: t('howItWorks.stepThreeDescription'), icon: Eye, number: '03' },
              { title: t('howItWorks.stepFourTitle'), description: t('howItWorks.stepFourDescription'), icon: Share2, number: '04' },
            ].map(({ title, description, icon: Icon, number }) => (
              <article key={number} className="grid gap-5 py-7 sm:grid-cols-[5rem_1fr_auto] sm:items-start">
                <span className="font-display text-3xl text-brand-gold">{number}</span>
                <div><h2 className="font-display text-3xl text-heading">{title}</h2><p className="mt-2 max-w-xl text-sm leading-7 text-muted">{description}</p></div>
                <span className="grid size-11 place-items-center rounded-full bg-brand-champagne/25 text-content"><Icon aria-hidden="true" size={19} /></span>
              </article>
            ))}
          </div>
        </div>
      </AnimatedSection>

      <AnimatedSection className="section-shell bg-canvas">
        <div className="container-shell grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <SectionHeading eyebrow={t('home.interactiveEyebrow')} title={t('howItWorks.previewTitle')} description={t('howItWorks.previewDescription')} />
          <div className="grid gap-4 sm:grid-cols-3">
            {content.experienceSteps.map((step) => (
              <article key={step.id} className="surface-card p-5 sm:p-6">
                <span className="grid size-10 place-items-center rounded-full bg-brand-champagne/25 text-content"><MarketingIcon name={step.id === 'open' ? 'sparkles' : step.id === 'discover' ? 'heart' : 'users'} size={18} /></span>
                <h3 className="mt-6 font-display text-2xl text-heading">{t(step.titleKey)}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{t(step.descriptionKey)}</p>
              </article>
            ))}
          </div>
        </div>
      </AnimatedSection>

      <section className="riwaya-dark-section section-shell border-t border-brand-champagne/15 bg-brand-primary/45 text-ivory">
        <div className="container-shell text-center">
          <p className="eyebrow">{t('home.finalEyebrow')}</p>
          <h2 className="mx-auto mt-4 max-w-2xl font-display text-5xl leading-none sm:text-6xl">{t('home.finalTitle')}</h2>
          <Link className="button button-gold mt-8" to="/create-invitation">{t('home.finalCta')}<ArrowUpLeft aria-hidden="true" size={16} /></Link>
        </div>
      </section>
    </>
  )
}
