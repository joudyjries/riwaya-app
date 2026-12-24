import { useMemo, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { marketingContent } from '@/features/marketing/data'
import { getMarketingContent } from '@/services/marketing.service'
import { EmptyState, Input } from '@/components/ui'
import { SectionHeading, SeoMeta } from '@/components/shared'
import type { FaqCategory } from '@/types/marketing'

const categories: Array<{ id: FaqCategory | 'all'; labelKey: string }> = [
  { id: 'all', labelKey: 'faq.allCategories' },
  { id: 'general', labelKey: 'faq.categoryGeneral' },
  { id: 'templates', labelKey: 'faq.categoryTemplates' },
  { id: 'experience', labelKey: 'faq.categoryExperience' },
  { id: 'orders', labelKey: 'faq.categoryOrders' },
]

export default function FaqPage() {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<FaqCategory | 'all'>('all')
  const { data: content = marketingContent } = useQuery({ queryKey: ['marketing-content'], queryFn: getMarketingContent, initialData: marketingContent })

  const filteredFaqs = useMemo(() => {
    const term = query.trim().toLowerCase()
    return content.faqs.filter((faq) => {
      const matchesCategory = category === 'all' || faq.category === category
      const searchableText = `${t(faq.questionKey)} ${t(faq.answerKey)}`.toLowerCase()
      return matchesCategory && (!term || searchableText.includes(term))
    })
  }, [category, content.faqs, query, t])

  return (
    <>
      <SeoMeta title={t('navigation.faq')} description={t('faq.description')} />
      <section className="page-shell">
        <div className="container-shell">
          <SectionHeading eyebrow={t('faq.eyebrow')} title={t('faq.title')} description={t('faq.description')} align="center" />
          <div className="mx-auto mt-12 max-w-4xl rounded-card border border-divider bg-surface p-4 shadow-sm sm:p-5">
            <label className="relative block">
              <span className="sr-only">{t('faq.searchPlaceholder')}</span>
              <Search aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted" size={17} />
              <Input className="ps-11" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('faq.searchPlaceholder')} aria-label={t('faq.searchPlaceholder')} />
            </label>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={t('faq.allCategories')}>
              {categories.map((item) => (
                <button key={item.id} className={`whitespace-nowrap rounded-pill border px-4 py-2 text-xs font-bold transition-colors ${category === item.id ? 'border-brand-champagne bg-brand-champagne text-brand-primary shadow-sm' : 'border-divider bg-surface/60 text-muted hover:border-brand-champagne'}`} type="button" role="tab" aria-selected={category === item.id} onClick={() => setCategory(item.id)}>
                  {t(item.labelKey)}
                </button>
              ))}
            </div>
          </div>

          {filteredFaqs.length ? (
            <div className="mx-auto mt-10 max-w-4xl divide-y divide-divider border-y border-divider">
              {filteredFaqs.map((faq) => (
                <details key={faq.id} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-display text-2xl text-heading marker:hidden">{t(faq.questionKey)}<ChevronDown aria-hidden="true" className="shrink-0 text-brand-gold transition-transform group-open:rotate-180" size={19} /></summary>
                  <p className="max-w-3xl pe-8 pt-4 text-sm leading-7 text-muted">{t(faq.answerKey)}</p>
                </details>
              ))}
            </div>
          ) : (
            <div className="mx-auto mt-10 max-w-4xl"><EmptyState title={t('faq.noResults')} description={t('faq.noResultsDescription')} /></div>
          )}
        </div>
      </section>
    </>
  )
}
