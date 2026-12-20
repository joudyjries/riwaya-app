import { Feather, Gem, WandSparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { AnimatedSection, SectionHeading, SeoMeta } from '@/components/shared'

export default function AboutPage() {
  const { t } = useTranslation()
  const principles = [
    { icon: Gem, title: t('about.principleOneTitle'), description: t('about.principleOneDescription') },
    { icon: Feather, title: t('about.principleTwoTitle'), description: t('about.principleTwoDescription') },
    { icon: WandSparkles, title: t('about.principleThreeTitle'), description: t('about.principleThreeDescription') },
  ]

  return (
    <>
      <SeoMeta title={t('navigation.about')} description={t('about.description')} />
      <section className="page-shell">
        <div className="container-shell">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
            <SectionHeading eyebrow={t('about.eyebrow')} title={t('about.title')} description={t('about.description')} />
            <div className="relative min-h-72 overflow-hidden rounded-panel bg-brand-primary p-8 text-ivory sm:min-h-96 sm:p-12">
              <div className="editorial-grid absolute inset-0 opacity-60" />
              <div className="relative flex h-full flex-col justify-between">
                <p className="text-xs tracking-[0.2em] text-brand-champagne">RIWAYA / PHILOSOPHY</p>
                <div>
                  <div className="gold-rule mb-5" />
                  <p className="max-w-md font-display text-4xl leading-[0.98] text-ivory sm:text-6xl">{t('home.finalTitle')}</p>
                </div>
                <p className="text-xs text-ivory/45">{t('brand.tagline')}</p>
              </div>
            </div>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {principles.map(({ icon: Icon, title, description }, index) => (
              <article key={title} className="surface-card p-6 sm:p-8">
                <span className="flex items-center justify-between"><span className="grid size-12 place-items-center rounded-full bg-brand-champagne/25 text-content"><Icon aria-hidden="true" size={21} /></span><span className="font-display text-2xl text-brand-gold/60">0{index + 1}</span></span>
                <h2 className="mt-9 font-display text-3xl text-heading">{title}</h2>
                <p className="mt-3 text-sm leading-7 text-muted">{description}</p>
              </article>
            ))}
          </div>
          <AnimatedSection className="mt-20 grid gap-10 border-t border-divider pt-14 lg:grid-cols-[0.8fr_1.2fr]">
            <SectionHeading eyebrow={t('about.storyEyebrow')} title={t('about.storyTitle')} description={t('about.storyDescription')} />
            <div className="space-y-3">
              {[t('about.manifestoOne'), t('about.manifestoTwo'), t('about.manifestoThree')].map((line, index) => (
                <div key={line} className="flex items-start gap-5 rounded-card border border-divider bg-surface p-5 sm:p-6">
                  <span className="font-display text-2xl text-brand-gold">0{index + 1}</span>
                  <p className="font-display text-2xl leading-tight text-heading">{line}</p>
                </div>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>
    </>
  )
}
