import { ArrowUpLeft } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui'
import { DesignCard } from '@/features/templates/DesignCard'
import { publicTemplateHref, publicTemplatesApi } from '@/services/public-templates.service'

export function FeaturedDesigns() {
  const { t } = useTranslation()
  const reduced = useReducedMotion()

  const query = useQuery({
    queryKey: ['public-templates', 'featured'],
    queryFn: async ({ signal }) => {
      const featured = await publicTemplatesApi.list({ featured: true }, signal)
      if (featured.items.length > 0) return featured.items
      const published = await publicTemplatesApi.list({}, signal)
      return published.items.slice(0, 6)
    },
  })

  const designs = query.data ?? []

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
        {query.isPending ? (
          <ol className="featured-design-rail" aria-label={t('home.featuredEyebrow')}>
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index}>
                <Skeleton className="aspect-[9/17] w-full rounded-card bg-[#51365f]/45" />
              </li>
            ))}
          </ol>
        ) : designs.length > 0 ? (
          <>
            <ol className="featured-design-rail" aria-label={t('home.featuredEyebrow')}>
              {designs.map((design, index) => (
                <motion.li key={design.id} initial={reduced ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.55, delay: reduced ? 0 : index * 0.07 }}>
                  <DesignCard design={design} to={publicTemplateHref(design)} />
                </motion.li>
              ))}
            </ol>
            <p className="featured-designs-swipe">{t('designGallery.swipeFeatured')}<span aria-hidden="true" /></p>
          </>
        ) : null}
      </div>
    </section>
  )
}
