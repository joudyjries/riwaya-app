import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpLeft } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ResponsiveImage } from '@/components/shared/responsive-image'

import type { MarketingOccasion } from '@/types/marketing'
import { designCategories } from '@/features/templates/gallery-designs'
import { occasionArt } from './occasion-art'
import './occasions-section.css'

interface OccasionsSectionProps {
  occasions: MarketingOccasion[]
}

export function OccasionsSection({ occasions }: OccasionsSectionProps) {
  const { t } = useTranslation()
  const reducedMotion = useReducedMotion()
  const rail = useRef<HTMLOListElement>(null)
  const railId = useId()
  const [position, setPosition] = useState({ first: 0, previous: false, next: false, progress: 0 })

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
    const progress = (offset + element.clientWidth) / element.scrollWidth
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
  }, [updatePosition, occasions.length])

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

  if (!occasions.length) return null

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
        {occasions.map((occasion, index) => {
          const art = occasionArt[occasion.id] ?? occasionArt.special
          const catalogPath = designCategories.some((category) => category === occasion.category) ? '/templates' : '/templates/interactive'
          const note = t(`home.occasionNotes.${occasion.id in occasionArt ? occasion.id : 'special'}`)
          return (
            <motion.li
              key={occasion.id}
              className="occasion-card"
              initial={reducedMotion ? false : { opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: Math.min(index, 3) * 0.06 }}
            >
              <Link
                className="occasion-cover"
                to={catalogPath + '?category=' + encodeURIComponent(occasion.category)}
                aria-label={`${t(occasion.labelKey)} — ${t('home.occasionsView')}`}
              >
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
                <span className="occasion-shade" aria-hidden="true" />
                <span className="occasion-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="occasion-caption">
                  <span className="occasion-rule" aria-hidden="true" />
                  <span className="occasion-card-title">{t(occasion.labelKey)}</span>
                  <span className="occasion-note">{note}</span>
                  <span className="occasion-discover">{t('home.occasionsView')}<ArrowUpLeft aria-hidden="true" size={18} strokeWidth={1.4} /></span>
                </span>
              </Link>
            </motion.li>
          )
        })}
      </ol>

      <div className="container-shell occasion-navigation">
        <div className="occasion-controls">
          <button type="button" onClick={() => move(-1)} disabled={!position.previous} aria-controls={railId} aria-label={t('home.occasionsPrevious')}>
            <ArrowRight aria-hidden="true" size={19} strokeWidth={1.4} />
          </button>
          <span className="occasion-count" dir="ltr" aria-live="polite" aria-atomic="true">
            <span className="sr-only">{t('home.occasionsPosition', { current: position.first + 1, total: occasions.length })}</span>
            <span aria-hidden="true">{String(position.first + 1).padStart(2, '0')}</span>
            <span className="occasion-progress" aria-hidden="true"><span style={{ scale: `${position.progress} 1` }} /></span>
            <span aria-hidden="true">{String(occasions.length).padStart(2, '0')}</span>
          </span>
          <button type="button" onClick={() => move(1)} disabled={!position.next} aria-controls={railId} aria-label={t('home.occasionsNext')}>
            <ArrowLeft aria-hidden="true" size={19} strokeWidth={1.4} />
          </button>
        </div>
        <Link className="occasion-all" to="/templates">{t('home.occasionsAll')}<ArrowUpLeft aria-hidden="true" size={16} strokeWidth={1.4} /></Link>
      </div>
    </section>
  )
}
