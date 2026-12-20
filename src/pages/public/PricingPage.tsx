import { Check, Minus } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { marketingContent } from '@/features/marketing/data'
import { getMarketingContent } from '@/services/marketing.service'
import { AnimatedSection, PricingPlanCard, SectionHeading, SeoMeta } from '@/components/shared'

export default function PricingPage() {
  const { t } = useTranslation()
  const { data: content = marketingContent } = useQuery({ queryKey: ['marketing-content'], queryFn: getMarketingContent, initialData: marketingContent })
  const comparisonRows = [
    { key: 'pricing.featureTemplates', values: [true, true, true] },
    { key: 'pricing.featureCustomization', values: [true, true, true] },
    { key: 'pricing.featureRsvp', values: [false, true, true] },
    { key: 'pricing.featureAnalytics', values: [false, true, true] },
    { key: 'pricing.featureSupport', values: [false, false, true] },
    { key: 'pricing.featureDesign', values: [false, false, true] },
  ]

  return (
    <>
      <SeoMeta title={t('navigation.pricing')} description={t('pricing.description')} />
      <section className="page-shell">
        <div className="container-shell">
          <SectionHeading eyebrow={t('pricing.eyebrow')} title={t('pricing.title')} description={t('pricing.description')} align="center" />
          <AnimatedSection className="mt-14 grid gap-5 lg:grid-cols-3 lg:items-stretch">
            {content.plans.map((plan) => <PricingPlanCard key={plan.id} plan={plan} />)}
          </AnimatedSection>

          <AnimatedSection className="mt-20">
            <h2 className="font-display text-4xl text-heading">{t('pricing.compareTitle')}</h2>
            <div className="mt-7 overflow-hidden rounded-card border border-divider bg-surface shadow-sm">
              <div className="grid grid-cols-[1.45fr_repeat(3,1fr)] border-b border-divider bg-brand-primary px-4 py-4 text-xs font-bold text-ivory sm:px-6">
                <span>{t('pricing.comparisonFeature')}</span><span className="text-center">{t('pricing.comparisonBeginning')}</span><span className="text-center">{t('pricing.comparisonStandard')}</span><span className="text-center">{t('pricing.comparisonCustom')}</span>
              </div>
              {comparisonRows.map((row) => (
                <div key={row.key} className="grid grid-cols-[1.45fr_repeat(3,1fr)] items-center border-b border-divider px-4 py-4 text-sm last:border-b-0 sm:px-6">
                  <span className="pe-2 text-muted">{t(row.key)}</span>
                  {row.values.map((included, index) => <span key={`${row.key}-${index}`} className="flex justify-center" title={included ? t('pricing.included') : t('pricing.notIncluded')} aria-label={included ? t('pricing.included') : t('pricing.notIncluded')}>{included ? <Check aria-hidden="true" className="text-brand-gold" size={17} /> : <Minus aria-hidden="true" className="text-muted" size={17} />}</span>)}
                </div>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>
    </>
  )
}
