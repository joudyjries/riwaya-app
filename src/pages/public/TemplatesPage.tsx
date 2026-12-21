import { useRef } from 'react'
import { ArrowUpLeft } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { SeoMeta } from '@/components/shared'
import { DesignCard } from '@/features/templates/DesignCard'
import { DesignLightbox } from '@/features/templates/DesignLightbox'
import { designCategories, galleryDesigns, type DesignCategory, type GalleryDesign } from '@/features/templates/gallery-designs'

export default function TemplatesPage() {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const results = useRef<HTMLDivElement>(null)
  const filters = useRef<HTMLDivElement>(null)
  const requestedCategory = params.get('category')
  const category = designCategories.includes(requestedCategory as DesignCategory) ? requestedCategory as DesignCategory : null
  const items = category ? galleryDesigns.filter((design) => design.category === category) : galleryDesigns
  const selected = galleryDesigns.find((design) => design.id === params.get('design'))
  const modalItems = selected && !items.some((item) => item.id === selected.id) ? galleryDesigns : items
  const title = t('designGallery.title').replace('\n', ' ')

  function setCategory(value: DesignCategory | null) {
    const header = document.querySelector('.home-header')?.getBoundingClientRect().height ?? 80
    const top = results.current ? results.current.getBoundingClientRect().top + window.scrollY - header - (filters.current?.getBoundingClientRect().height ?? 0) - 14 : 0
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'instant' })
    const next = new URLSearchParams()
    if (value) next.set('category', value)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  function selectDesign(design: GalleryDesign) {
    const next = new URLSearchParams(params)
    next.set('design', design.id)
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
            {([null, ...designCategories] as const).map((value) => {
              const count = value ? galleryDesigns.filter((design) => design.category === value).length : galleryDesigns.length
              return <button key={value ?? 'all'} type="button" data-category={value ?? 'all'} aria-pressed={category === value} onClick={() => setCategory(value)}>
                <span>{value ? t('designGallery.categories.' + value) : t('designGallery.all')}</span><span className="design-filter-count">{count}</span>
              </button>
            })}
          </div>
        </div>
        <div className="container-shell">
          <div className="design-gallery-results" ref={results}><span role="status" aria-live="polite">{t('designGallery.count', { count: items.length })}</span><span>{t('designGallery.tapToPreview')}</span></div>
          <div className="design-gallery-grid">
            {items.map((design, index) => {
              const next = new URLSearchParams(params)
              next.set('design', design.id)
              return <motion.article key={(category ?? 'all') + design.id} initial={reduced ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.06 }} transition={{ duration: 0.4, delay: reduced ? 0 : index % 4 * 0.035 }}>
                <DesignCard design={design} to={'/templates?' + next.toString()} modalEntry />
              </motion.article>
            })}
          </div>
          <div className="design-gallery-end"><span aria-hidden="true" /><p>{t('designGallery.closing')}</p><Link to="/templates/interactive">{t('designGallery.interactive')}<ArrowUpLeft aria-hidden="true" size={15} strokeWidth={1.3} /></Link></div>
        </div>
      </section>
      {selected && <DesignLightbox design={selected} designs={modalItems} onSelect={selectDesign} onClose={closePreview} />}
    </>
  )
}
