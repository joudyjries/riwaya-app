import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpLeft } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { ResponsiveImage } from '@/components/shared/responsive-image'
import { publicCategoriesApi } from '@/services/categories.service'
import { occasionArt } from './occasion-art'
import './occasions-section.css'

export function OccasionsSection() {
  const { t, i18n } = useTranslation()
  const reducedMotion = useReducedMotion()
  const rail = useRef<HTMLOListElement>(null)
  const railId = useId()
  const [position, setPosition] = useState({ first: 0, previous: false, next: false, progress: 0 })
  const isArabic = i18n.language.startsWith('ar')

  const query = useQuery({
    queryKey: ['public-categories'],
    queryFn: ({ signal }) => publicCategoriesApi.list(signal),
  })

  const categories = useMemo(() => query.data?.items ?? [], [query.data])

  const updatePosition = useCallback(() => {
    const element = rail.current
    if (!element) return
    const bounds = element.getBoundingClientRect()
    const rtl = getComputedStyle(element).direction === 'rtl'
    const gutter = parseFloat(getComputedStyle(element).paddingInlineStart)
    const edge = rtl ? bounds.right - gutter : bounds.left + gutter
    const cards = Array.from(element.children)
    let first = 0
    let nearest = Infinity
    cards.forEach((card, index) => {
      const box = card.getBoundingClientRect()
      const distance = Math.abs((rtl ? box.right : box.left) - edge)
      if (distance < nearest) {
        nearest = distance
        first = index
      }
    })
    const offset = Math.abs(element.scrollLeft)
    const limit = element.scrollWidth - element.clientWidth
    const progress = element.scrollWidth > 0 ? (offset + element.clientWidth) / element.scrollWidth : 1
    setPosition((previous) => (
      previous.first === first && previous.previous === (offset > 2) &&
      previous.next === (offset < limit - 2) && Math.abs(previous.progress - progress) < 0.001
        ? previous
        : { first, previous: offset > 2, next: offset < limit - 2, progress }
    ))
  }, [])

  useEffect(() => {
    if (!rail.current) return
    const observer = new ResizeObserver(updatePosition)
    observer.observe(rail.current)
    return () => observer.disconnect()
  }, [updatePosition, categories.length])

  function move(direction: number) {
    const element = rail.current
    const first = element?.firstElementChild
    if (!element || !first) return
    const css = getComputedStyle(element)
    const step = first.getBoundingClientRect().width + parseFloat(css.columnGap)
    element.scrollBy({
      left: step * direction * (css.direction === 'rtl' ? -1 : 1),
      behavior: reducedMotion ? 'instant' : 'smooth',
    })
  }

  if (!query.isPending && !categories.length) return null

  return (
    <section id="occasions" className="occasions-section satin-accent" aria-labelledby="occasions-title">
      <div className="container-shell occasion-heading">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.7 }}
        >
          <p className="occasion-kicker">{t('home.occasionsEyebrow')}</p>
          <h2 id="occasions-title">
            {t('home.occasionsTitle').split('\n').map((line) => <span key={line}>{line}</span>)}
          </h2>
          <p className="occasion-intro">{t('home.occasionsCollectionDescription')}</p>
        </motion.div>
        <p className="occasion-swipe"><span aria-hidden="true" />{t('home.occasionsSwipe')}</p>
      </div>

      <ol
        id={railId}
        ref={rail}
        className="occasion-gallery"
        aria-label={t('home.occasionsEyebrow')}
        onScroll={updatePosition}
      >
        {categories.map((category, index) => {
          const art = occasionArt[category.slug] ?? occasionArt[category.id] ?? occasionArt.special
          const title = isArabic ? category.nameAr : category.nameEn
          const fallbackNote = t(`home.occasionNotes.${category.slug in occasionArt ? category.slug : 'special'}`)
          const note = (isArabic ? category.descriptionAr : category.descriptionEn).trim() || fallbackNote
          const targetHref = `/templates?category=${encodeURIComponent(category.id)}`

          return (
            <motion.li
              key={category.id}
              className="occasion-card"
              initial={reducedMotion ? false : { opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: Math.min(index, 3) * 0.06 }}
            >
              <Link
                className="occasion-cover"
                to={targetHref}
                aria-label={`${title} — ${t('home.occasionsView')}`}
              >
                {category.coverImage ? (
                  <img
                    src={category.coverImage}
                    alt=""
                    width={720}
                    height={960}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <ResponsiveImage
                    src={art.small}
                    srcSet={`${art.small} 360w, ${art.large} 720w`}
                    avifSrcSet={`${art.avifSmall} 360w, ${art.avifLarge} 720w`}
                    sizes="(min-width: 640px) 312px, 73vw"
                    alt=""
                    width={720}
                    height={960}
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <span className="occasion-shade" aria-hidden="true" />
                <span className="occasion-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="occasion-caption">
                  <span className="occasion-rule" aria-hidden="true" />
                  <span className="occasion-card-title">{title}</span>
                  <span className="occasion-note">{note}</span>
                  <span className="occasion-discover">{t('home.occasionsView')}<ArrowUpLeft aria-hidden="true" size={18} strokeWidth={1.4} /></span>
                </span>
              </Link>
            </motion.li>
          )
        })}
      </ol>

      {categories.length > 0 && (
        <div className="container-shell occasion-navigation">
          <div className="occasion-controls">
            <button type="button" onClick={() => move(-1)} disabled={!position.previous} aria-controls={railId} aria-label={t('home.occasionsPrevious')}>
              <ArrowRight aria-hidden="true" size={19} strokeWidth={1.4} />
            </button>
            <span className="occasion-count" dir="ltr" aria-live="polite" aria-atomic="true">
              <span className="sr-only">{t('home.occasionsPosition', { current: position.first + 1, total: categories.length })}</span>
              <span aria-hidden="true">{String(position.first + 1).padStart(2, '0')}</span>
              <span className="occasion-progress" aria-hidden="true"><span style={{ scale: `${position.progress} 1` }} /></span>
              <span aria-hidden="true">{String(categories.length).padStart(2, '0')}</span>
            </span>
            <button type="button" onClick={() => move(1)} disabled={!position.next} aria-controls={railId} aria-label={t('home.occasionsNext')}>
              <ArrowLeft aria-hidden="true" size={19} strokeWidth={1.4} />
            </button>
          </div>
          <Link className="occasion-all" to="/templates">{t('home.occasionsAll')}<ArrowUpLeft aria-hidden="true" size={16} strokeWidth={1.4} /></Link>
        </div>
      )}
    </section>
  )
}
