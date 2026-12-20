import { ArrowUpLeft, ChevronDown } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { HomeHero } from '@/features/marketing/HomeHero'
import { OccasionsSection } from '@/features/marketing/OccasionsSection'
import { InvitationExperience } from '@/features/marketing/InvitationExperience'
import { LuxuryFeatures } from '@/features/marketing/LuxuryFeatures'
import { InvitationJourney } from '@/features/marketing/InvitationJourney'
import { marketingContent } from '@/features/marketing/data'
import { getMarketingContent } from '@/services/marketing.service'
import { useAdminStore } from '@/stores/admin.store'
import { AnimatedSection, SectionHeading, SeoMeta, TemplateCard } from '@/components/shared'

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.075 } },
}

const staggerItem = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
} as const

export default function HomePage() {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const { data: content = marketingContent } = useQuery({ queryKey: ['marketing-content'], queryFn: getMarketingContent, initialData: marketingContent })
  const adminTemplates = useAdminStore((state) => state.templates)
  const contentSettings = useAdminStore((state) => state.contentSettings)
  const catalog = adminTemplates
  const preferredFeatured = catalog.filter((template) => contentSettings.featuredTemplateIds.includes(template.id) && template.status !== 'draft' && template.isPublished)
  const featuredTemplates = (preferredFeatured.length > 0 ? preferredFeatured : catalog.filter((template) => template.isFeatured && template.status !== 'draft' && template.isPublished)).slice(0, 3)
  const readyTemplate = catalog.find((template) => template.status === 'ready' && template.isPublished) ?? catalog[0]

  return (
    <>
      <SeoMeta title={t('navigation.home')} description={t('home.description')} />

      <HomeHero />

      <OccasionsSection occasions={content.occasions} />

      <AnimatedSection className="section-shell bg-canvas">
        <div className="container-shell">
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
            <SectionHeading eyebrow={t('home.featuredEyebrow')} title={t('home.featuredTitle')} description={t('home.featuredDescription')} />
            <Link className="button button-outline shrink-0 self-start md:self-end" to="/templates">{t('common.viewAll')}<ArrowUpLeft aria-hidden="true" size={16} /></Link>
          </div>
          <motion.div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3" variants={staggerContainer} initial={reduceMotion ? false : 'hidden'} whileInView={reduceMotion ? undefined : 'visible'} viewport={{ once: true, amount: 0.12 }}>
            {featuredTemplates.map((template) => <motion.div key={template.id} variants={staggerItem}><TemplateCard template={template} /></motion.div>)}
          </motion.div>
        </div>
      </AnimatedSection>

      <InvitationExperience steps={content.experienceSteps} previewHref={readyTemplate?.demoUrl} />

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
