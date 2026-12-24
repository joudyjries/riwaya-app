import { ArrowUpLeft, ChevronDown } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { HomeHero } from '@/features/marketing/HomeHero'
import { FeaturedDesigns } from '@/features/marketing/FeaturedDesigns'
import { OccasionsSection } from '@/features/marketing/OccasionsSection'
import { InvitationExperience } from '@/features/marketing/InvitationExperience'
import { LuxuryFeatures } from '@/features/marketing/LuxuryFeatures'
import { InvitationJourney } from '@/features/marketing/InvitationJourney'
import { marketingContent } from '@/features/marketing/data'
import { getMarketingContent } from '@/services/marketing.service'
import { AnimatedSection, SectionHeading, SeoMeta } from '@/components/shared'

export default function HomePage() {
  const { t } = useTranslation()
  const { data: content = marketingContent } = useQuery({ queryKey: ['marketing-content'], queryFn: getMarketingContent, initialData: marketingContent })

  return (
    <>
      <SeoMeta title={t('navigation.home')} description={t('home.description')} />

      <HomeHero />

      <div className="riwaya-section-ornament" aria-hidden="true">
        <svg width="26" height="18" viewBox="0 0 26 18" fill="none"><path d="M13 1L15.4 7.2L22 9L15.4 10.8L13 17L10.6 10.8L4 9L10.6 7.2L13 1Z" fill="currentColor" opacity=".88" /></svg>
      </div>

      <OccasionsSection />

      <FeaturedDesigns />

      <div className="riwaya-section-ornament" aria-hidden="true">
        <svg width="26" height="18" viewBox="0 0 26 18" fill="none"><path d="M13 1L15.4 7.2L22 9L15.4 10.8L13 17L10.6 10.8L4 9L10.6 7.2L13 1Z" fill="currentColor" opacity=".88" /></svg>
      </div>

      <InvitationExperience steps={content.experienceSteps} previewHref="https://invite-wdding.vercel.app/" />

      <LuxuryFeatures features={content.features} />

      <InvitationJourney steps={content.journeySteps} />

      <AnimatedSection className="section-shell bg-canvas">
        <div className="container-shell">
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
            <SectionHeading eyebrow={t('home.faqEyebrow')} title={t('home.faqTitle')} description={t('home.faqDescription')} />
            <Link className="button button-outline shrink-0 self-start md:self-end" to="/faq">{t('common.learnMore')}<ArrowUpLeft aria-hidden="true" size={16} /></Link>
          </div>
          <div className="mt-10 divide-y divide-divider border-y border-divider">
            {content.faqs.slice(0, 3).map((faq) => (
              <details key={faq.id} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-display text-2xl text-heading marker:hidden">{t(faq.questionKey)}<ChevronDown aria-hidden="true" className="shrink-0 text-brand-gold transition-transform group-open:rotate-180" size={19} /></summary>
                <p className="max-w-3xl pe-8 pt-4 text-sm leading-7 text-muted">{t(faq.answerKey)}</p>
              </details>
            ))}
          </div>
        </div>
      </AnimatedSection>

    </>
  )
}
