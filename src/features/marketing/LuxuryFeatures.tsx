import { useId, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { ArrowUpLeft, Check, ChevronDown, Feather, Hourglass, Music2, UserRound, Users, type LucideIcon } from 'lucide-react'
import { AnimatePresence, motion, useInView, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import stationery from '@/assets/optimized/features/features-stationery-720.webp'
import stationeryAvif from '@/assets/optimized/features/features-stationery-720.avif'
import stationerySmall from '@/assets/optimized/features/features-stationery-360.webp'
import stationerySmallAvif from '@/assets/optimized/features/features-stationery-360.avif'
import music from '@/assets/optimized/features/features-music-720.webp'
import musicAvif from '@/assets/optimized/features/features-music-720.avif'
import musicSmall from '@/assets/optimized/features/features-music-360.webp'
import musicSmallAvif from '@/assets/optimized/features/features-music-360.avif'
import hourglass from '@/assets/optimized/features/features-hourglass-720.webp'
import hourglassAvif from '@/assets/optimized/features/features-hourglass-720.avif'
import hourglassSmall from '@/assets/optimized/features/features-hourglass-360.webp'
import hourglassSmallAvif from '@/assets/optimized/features/features-hourglass-360.avif'
import { MarketingIcon } from '@/components/shared'
import { ResponsiveImage } from '@/components/shared/responsive-image'
import type { MarketingFeature } from '@/types/marketing'
import { useScrollTimeline } from './use-scroll-timeline'
import './luxury-features.css'

const featureIcons: Record<string, LucideIcon> = {
  personalization: Feather,
  music: Music2,
  countdown: Hourglass,
  rsvp: Check,
  guests: Users,
}

function FeatureTrack({ elapsed, start, end }: { elapsed: MotionValue<number>; start: number; end: number }) {
  const fill = useTransform(elapsed, [start, end], [0, 1])
  return <span className="features-tab-track" aria-hidden="true"><motion.span style={{ scaleX: fill }} /></span>
}

function FeatureArtwork({ feature, revealed, reduced }: { feature: MarketingFeature; revealed: boolean; reduced: boolean | null }) {
  const { t, i18n } = useTranslation()
  if (feature.id === 'personalization') {
    return (
      <>
        <ResponsiveImage src={stationery} srcSet={stationerySmall + ' 360w, ' + stationery + ' 720w'} avifSrcSet={stationerySmallAvif + ' 360w, ' + stationeryAvif + ' 720w'} sizes="(min-width: 1024px) 520px, 94vw" alt="" width={720} height={720} decoding="async" />
        <div className="features-ink">
          <span className="features-ink-brand" lang="en" dir="ltr">RIWAYA</span>
          <motion.p initial={false} animate={{ clipPath: reduced || revealed ? 'inset(0 0 0 0)' : i18n.dir() === 'rtl' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }} transition={{ duration: reduced ? 0 : 1.3, ease: 'easeOut' }}>{t('home.featuresShowcase.sampleTitle')}</motion.p>
          <span className="features-ink-rule" />
          <span className="features-ink-copy">{t('home.featuresShowcase.sampleCopy')}</span>
        </div>
      </>
    )
  }
  if (feature.id === 'music' || feature.id === 'countdown') {
    const isMusic = feature.id === 'music'
    return (
      <>
        <ResponsiveImage src={isMusic ? music : hourglass} srcSet={isMusic ? musicSmall + ' 360w, ' + music + ' 720w' : hourglassSmall + ' 360w, ' + hourglass + ' 720w'} avifSrcSet={isMusic ? musicSmallAvif + ' 360w, ' + musicAvif + ' 720w' : hourglassSmallAvif + ' 360w, ' + hourglassAvif + ' 720w'} sizes="(min-width: 1024px) 520px, 94vw" alt="" width={720} height={480} decoding="async" />
        {isMusic && <div className="features-wave">{Array.from({ length: 13 }, (_, index) => <span key={index} style={{ '--bar': index, '--level': [0.3, 0.5, 0.8, 0.55, 1, 0.7, 0.9, 0.6, 1, 0.5, 0.75, 0.45, 0.25][index] } as CSSProperties} />)}</div>}
      </>
    )
  }
  if (feature.id === 'rsvp') {
    return (
      <div className="features-note features-rsvp">
        <motion.span className="features-note-seal" initial={reduced ? false : { opacity: 0, rotate: -15 }} animate={{ opacity: 1, rotate: 0 }} transition={{ duration: 0.65 }}><Check size={32} strokeWidth={1.1} /></motion.span>
        <p>{t('home.experienceDemo.letterCopy')}</p>
        <span className="features-note-rule" />
        <span className="features-note-trial">{t('home.experienceDemo.trial')}</span>
      </div>
    )
  }
  if (feature.id === 'guests') {
    return (
      <div className="features-note features-guest-book">
        <div className="features-guest-heading"><Users size={18} strokeWidth={1.3} /><span>{t('home.featuresShowcase.guestList')}</span></div>
        {[0, 1, 2].map((row) => (
          <motion.div className="features-guest-row" key={row} initial={reduced ? false : { opacity: 0, x: i18n.dir() === 'rtl' ? 12 : -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: reduced ? 0 : row * 0.13 }}>
            <span className="features-avatar"><UserRound size={15} strokeWidth={1.2} /></span><span className="features-guest-line" /><Check size={14} strokeWidth={1.4} />
          </motion.div>
        ))}
        <span className="features-note-trial">{t('home.experienceDemo.trial')}</span>
      </div>
    )
  }
  return <span className="features-art-fallback"><MarketingIcon name={feature.icon} size={64} /></span>
}

export function LuxuryFeatures({ features }: { features: MarketingFeature[] }) {
  const { t, i18n } = useTranslation()
  const id = useId()
  const reduced = useReducedMotion()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const track = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLElement>(null)
  const anchor = useRef<HTMLDivElement>(null)
  const caption = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const revealed = useInView(stage, { once: true, amount: 0.45 })
  const visible = useInView(stage, { amount: 0.15 })
  const timing = features.map((_, position) => ({ start: position * 4500, end: (position + 1) * 4500 }))
  const timeline = useScrollTimeline({ track, content, anchor, frame: stage, resizeTarget: stage, end: caption, stages: timing, reduced })
  const index = Math.min(timeline.active, features.length - 1)
  const current = features[index]
  const nextLabel = t('home.scrollStory.' + (index === features.length - 1 ? 'continue' : 'next'))

  function navigate(event: KeyboardEvent<HTMLButtonElement>, from: number) {
    let next: number
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = features.length - 1
    else if (event.key === 'ArrowRight') next = (from + (i18n.dir() === 'rtl' ? -1 : 1) + features.length) % features.length
    else if (event.key === 'ArrowLeft') next = (from + (i18n.dir() === 'rtl' ? 1 : -1) + features.length) % features.length
    else return
    event.preventDefault()
    timeline.select(next)
    buttons.current[next]?.focus({ preventScroll: true })
  }

  if (!current) return null

  return (
    <div className="scroll-story" ref={track}>
    <section className="luxury-features scroll-story-content satin-accent satin-accent-right" ref={content} id="home-features" aria-labelledby={id + '-title'}>
      <div className="container-shell features-layout">
        <motion.header className="features-heading" initial={reduced ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.65 }}>
          <p className="features-eyebrow">{t('home.featuresEyebrow')}</p>
          <h2 id={id + '-title'}>{t('home.featuresTitle').split('\n').map((line) => <span key={line}>{line}</span>)}</h2>
          <p className="features-intro">{t('home.featuresDescription')}</p>
        </motion.header>

        <div className="features-showcase" ref={anchor} data-scroll-driven={timeline.enabled} data-pinned={timeline.pinned} data-finished={timeline.finished}>
          <div className="features-tabs" role="tablist" aria-label={t('home.featuresShowcase.explore')}>
            {features.map((feature, tabIndex) => {
              const Icon = featureIcons[feature.id]
              const selected = current.id === feature.id
              return (
                <button key={feature.id} type="button" role="tab" id={id + '-tab-' + tabIndex} aria-selected={selected} aria-controls={id + '-panel'} tabIndex={selected ? 0 : -1} onClick={() => timeline.select(tabIndex)} onKeyDown={(event) => navigate(event, tabIndex)} ref={(node) => { buttons.current[tabIndex] = node }} data-complete={tabIndex < index}>
                  <span className="features-tab-icon" aria-hidden="true">{Icon ? <Icon size={20} strokeWidth={1.25} /> : <MarketingIcon name={feature.icon} size={20} />}</span>
                  <span>{t('home.featuresShowcase.tabs.' + feature.id, { defaultValue: t(feature.titleKey) })}</span>
                  <FeatureTrack elapsed={timeline.elapsed} start={timing[tabIndex].start} end={timing[tabIndex].end} />
                </button>
              )
            })}
          </div>

          <div className="features-panel" id={id + '-panel'} role="tabpanel" aria-labelledby={id + '-tab-' + index} data-feature={current.id}>
            <div className="features-stage" ref={stage} data-seen={revealed} data-visible={visible}>
              <button className="features-playback" type="button" onClick={timeline.next} aria-label={nextLabel} title={nextLabel}>
                <ChevronDown aria-hidden="true" size={17} strokeWidth={1.4} />
              </button>
              <AnimatePresence initial={false} mode="wait">
                <motion.div className={'features-art features-art-' + current.id} key={current.id} aria-hidden="true" initial={{ opacity: 0, y: reduced ? 0 : 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.32 }}>
                  <FeatureArtwork feature={current} revealed={revealed} reduced={reduced} />
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="features-copy">
              <div className="features-caption" ref={caption} aria-live="polite" aria-atomic="true">
                <AnimatePresence initial={false} mode="wait">
                  <motion.div key={current.id} initial={{ opacity: 0, y: reduced ? 0 : 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.23 }}>
                    <span className="features-caption-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}<span />{String(features.length).padStart(2, '0')}</span>
                    <h3>{t(current.titleKey)}</h3>
                    <p>{t(current.descriptionKey)}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
              <Link className="features-create" to="/create-invitation">{t('home.primaryCta')}<ArrowUpLeft aria-hidden="true" size={16} strokeWidth={1.4} /></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
    </div>
  )
}

