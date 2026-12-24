import { useMemo, useRef } from 'react'
import { ArrowUpLeft } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'motion/react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { SeoMeta } from '@/components/shared'
import { Button, EmptyState, Skeleton } from '@/components/ui'
import { DesignCard } from '@/features/templates/DesignCard'
import { DesignLightbox } from '@/features/templates/DesignLightbox'
import { publicTemplatesApi } from '@/services/public-templates.service'
import type { PublicTemplateRecord } from '../../../packages/shared/src/templates'

export default function TemplatesPage() {
  const { t, i18n } = useTranslation()
  const reduced = useReducedMotion()
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const results = useRef<HTMLDivElement>(null)
  const filters = useRef<HTMLDivElement>(null)
  const isArabic = i18n.language.startsWith('ar')

  const query = useQuery({
    queryKey: ['public-templates', 'gallery'],
    queryFn: ({ signal }) => publicTemplatesApi.list({}, signal),
  })

  const allItems = useMemo(() => query.data?.items ?? [], [query.data])
  const categories = useMemo(() => query.data?.categories ?? [], [query.data])
  const requestedCategory = params.get('category')
  const category = categories.some((item) => item.id === requestedCategory) ? requestedCategory : null
  const items = useMemo(
    () => (category ? allItems.filter((design) => design.categoryId === category) : allItems),
    [allItems, category],
  )
  const selectedKey = params.get('design')
  const selected = selectedKey ? allItems.find((design) => design.slug === selectedKey || design.id === selectedKey) : undefined
  const modalItems = selected && !items.some((item) => item.id === selected.id) ? allItems : items
  const title = t('designGallery.title').replace('\n', ' ')

  function setCategory(value: string | null) {
    const header = document.querySelector('.home-header')?.getBoundingClientRect().height ?? 80
    const top = results.current ? results.current.getBoundingClientRect().top + window.scrollY - header - (filters.current?.getBoundingClientRect().height ?? 0) - 14 : 0
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'instant' })
    const next = new URLSearchParams()
    if (value) next.set('category', value)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  function selectDesign(design: PublicTemplateRecord) {
    const next = new URLSearchParams(params)
    next.set('design', design.slug)
    setParams(next, { replace: true, preventScrollReset: true, state: location.state })
  }

  function closePreview() {
    if (location.state?.galleryModal) {
      void navigate(-1)
      return
    }
    const next = new URLSearchParams(params)
    next.delete('design')
    setParams(next, { replace: true, preventScrollReset: true })
  }

  return (
    <>
      <SeoMeta title={title} description={t('designGallery.description')} />
      <section className="design-gallery-page" aria-labelledby="design-gallery-title">
        <motion.header className="design-gallery-heading container-shell" initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <p className="design-gallery-eyebrow">{t('designGallery.eyebrow')}</p>
          <h1 id="design-gallery-title">{t('designGallery.title').split('\n').map((line) => <span key={line}>{line}</span>)}</h1>
          <p>{t('designGallery.description')}</p>
        </motion.header>
        <div className="design-gallery-filter-shell" ref={filters}>
          <div className="design-gallery-filters container-shell" role="group" aria-label={t('designGallery.filterLabel')}>
            <button key="all" type="button" data-category="all" aria-pressed={category === null} onClick={() => setCategory(null)}>
              <span>{t('designGallery.all')}</span><span className="design-filter-count">{allItems.length}</span>
            </button>
            {categories.map((entry) => (
              <button key={entry.id} type="button" data-category={entry.id} aria-pressed={category === entry.id} onClick={() => setCategory(entry.id)}>
                <span>{isArabic ? entry.nameAr : entry.nameEn}</span><span className="design-filter-count">{entry.count}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="container-shell">
          <div className="design-gallery-results" ref={results}>
            <span role="status" aria-live="polite">{t('designGallery.count', { count: items.length })}</span>
            <span>{t('designGallery.tapToPreview')}</span>
          </div>
          {query.isPending ? (
            <div className="design-gallery-grid">
              {Array.from({ length: 8 }, (_, index) => (
                <Skeleton key={index} className="aspect-[9/17] w-full rounded-card bg-[#51365f]/45" />
              ))}
            </div>
          ) : query.isError ? (
            <EmptyState
              title={t('admin.templatesManager.loadError')}
              description={t('templates.noResultsDescription')}
              action={
                <Button type="button" variant="outline" onClick={() => { void query.refetch() }}>
                  {t('admin.templatesManager.retry')}
                </Button>
              }
            />
          ) : items.length === 0 ? (
            <EmptyState title={t('templates.noResults')} description={t('templates.noResultsDescription')} />
          ) : (
            <div className="design-gallery-grid">
              {items.map((design, index) => {
                const next = new URLSearchParams(params)
                next.set('design', design.slug)
                return (
                  <motion.article key={(category ?? 'all') + design.id} initial={reduced ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.06 }} transition={{ duration: 0.4, delay: reduced ? 0 : index % 4 * 0.035 }}>
                    <DesignCard design={design} to={'/templates?' + next.toString()} modalEntry />
                  </motion.article>
                )
              })}
            </div>
          )}
          <div className="design-gallery-end"><span aria-hidden="true" /><p>{t('designGallery.closing')}</p><Link to="/templates/interactive">{t('designGallery.interactive')}<ArrowUpLeft aria-hidden="true" size={15} strokeWidth={1.3} /></Link></div>
        </div>
      </section>
      {selected && <DesignLightbox design={selected} designs={modalItems} onSelect={selectDesign} onClose={closePreview} />}
    </>
  )
}
