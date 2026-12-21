import { ArrowUpLeft } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { DesignCard } from '@/features/templates/DesignCard'
import { designHref, featuredDesigns } from '@/features/templates/gallery-designs'

export function FeaturedDesigns() {
  const { t } = useTranslation()
  const reduced = useReducedMotion()

  return (
    <section className="featured-designs" id="featured-templates" aria-labelledby="featured-designs-title">
      <div className="container-shell">
        <div className="featured-designs-heading">
          <motion.div initial={reduced ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.55 }}>
            <p className="design-gallery-eyebrow">{t('home.featuredEyebrow')}</p>
            <h2 id="featured-designs-title">{t('home.featuredTitle')}</h2>
            <p className="featured-designs-intro">{t('designGallery.featuredDescription')}</p>
          </motion.div>
          <Link className="button button-outline featured-designs-all" to="/templates">{t('common.viewAll')}<ArrowUpLeft aria-hidden="true" size={16} strokeWidth={1.3} /></Link>
        </div>
        <ol className="featured-design-rail" aria-label={t('home.featuredEyebrow')}>
          {featuredDesigns.map((design, index) => (
            <motion.li key={design.id} initial={reduced ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.55, delay: reduced ? 0 : index * 0.07 }}>
              <DesignCard design={design} to={designHref(design)} imageSizes="(min-width: 1024px) 384px, (min-width: 640px) 352px, 82vw" />
            </motion.li>
          ))}
        </ol>
        <p className="featured-designs-swipe">{t('designGallery.swipeFeatured')}<span aria-hidden="true" /></p>
      </div>
    </section>
  )
}
