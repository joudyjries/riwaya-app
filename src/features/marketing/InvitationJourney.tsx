import { useId, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { ArrowUpLeft, CalendarDays, Check, ChevronDown, Eye, Feather, Heart, LayoutTemplate, Link2, Mail, MapPin, MessageCircle, Monitor, Send, Smartphone, Sparkles, UserRound } from 'lucide-react'
import { AnimatePresence, motion, useInView, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import previewPaper from '@/assets/optimized/experience/experience-invitation-360.webp'
import previewPaperAvif from '@/assets/optimized/experience/experience-invitation-360.avif'
import { ResponsiveImage } from '@/components/shared/responsive-image'
import type { MarketingStep } from '@/types/marketing'
import { useScrollTimeline } from './use-scroll-timeline'
import './invitation-journey.css'

function JourneyTrack({ elapsed, start, end }: { elapsed: MotionValue<number>; start: number; end: number }) {
  const fill = useTransform(elapsed, [start, end], [0, 1])
  return <span className="journey-track" aria-hidden="true"><motion.span style={{ scaleX: fill }} /></span>
}

function JourneyScene({ step, revealed, reduced }: { step: MarketingStep; revealed: boolean; reduced: boolean | null }) {
  const { t } = useTranslation()
  const fields = [
    { id: 'names', icon: UserRound },
    { id: 'date', icon: CalendarDays },
    { id: 'place', icon: MapPin },
  ] as const
  const headerIcons = { choose: LayoutTemplate, shape: Feather, review: Eye, share: Send }
  const Icon = headerIcons[step.id as keyof typeof headerIcons] ?? Sparkles
  const entry = (delay = 0) => ({
    initial: reduced ? false as const : { opacity: 0, y: 8 },
    animate: { opacity: reduced || revealed ? 1 : 0, y: reduced || revealed ? 0 : 8 },
    transition: { duration: reduced ? 0 : 0.45, delay: reduced ? 0 : delay },
  })

  return (
    <div className={'journey-workbench journey-workbench-' + step.id}>
      <div className="journey-workbench-heading"><Icon size={17} strokeWidth={1.3} /><span>{t('home.journeyDemo.scenes.' + step.id, { defaultValue: t(step.titleKey) })}</span></div>

      {step.id === 'choose' ? (
        <div className="journey-templates">
          {['classic', 'royal', 'soft'].map((style, index) => (
            <motion.div className="journey-template" key={style} data-selected={index === 1} {...entry(index * 0.12)}>
              <div className={'journey-template-paper journey-template-' + style}>
                {index === 1 ? <Heart size={21} strokeWidth={1} /> : index === 0 ? <Feather size={21} strokeWidth={1} /> : <Sparkles size={21} strokeWidth={1} />}
                <span className="journey-template-line" /><span className="journey-template-line journey-template-line-short" />
                {index === 1 && <span className="journey-template-check"><Check size={11} strokeWidth={1.5} /></span>}
              </div>
              <span>{t('home.journeyDemo.styles.' + style)}</span>
            </motion.div>
          ))}
        </div>
      ) : step.id === 'shape' ? (
        <div className="journey-form">
          {fields.map(({ id, icon: FieldIcon }, index) => (
            <motion.div className="journey-form-row" key={id} {...entry(index * 0.1)}>
              <FieldIcon size={14} strokeWidth={1.2} /><span>{t('home.journeyDemo.fields.' + id)}</span>
              <motion.span className="journey-field-line" initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: reduced ? 0 : 0.7, delay: reduced ? 0 : 0.15 + index * 0.1 }} />
            </motion.div>
          ))}
          <div className="journey-colours">{['#573147', '#ac8346', '#75806a'].map((colour) => <span key={colour} style={{ '--journey-colour': colour } as CSSProperties} />)}<Feather size={15} strokeWidth={1.2} /></div>
        </div>
      ) : step.id === 'review' ? (
        <div className="journey-review">
          <motion.div className="journey-preview-paper" {...entry()}>
            <ResponsiveImage src={previewPaper} avifSrcSet={previewPaperAvif} alt="" width={360} height={360} />
            <span><Feather size={21} strokeWidth={1} />{t('home.journeyDemo.invitation')}</span>
          </motion.div>
          <div className="journey-review-checks">
            {fields.map(({ id }, index) => <motion.span key={id} {...entry(0.15 + index * 0.12)}><Check size={14} strokeWidth={1.4} />{t('home.journeyDemo.fields.' + id)}</motion.span>)}
            <div className="journey-devices"><Smartphone size={20} strokeWidth={1.2} /><Monitor size={24} strokeWidth={1.2} /></div>
          </div>
        </div>
      ) : step.id === 'share' ? (
        <div className="journey-share">
          <motion.span className="journey-share-symbol" {...entry()}><Link2 size={24} strokeWidth={1.2} /></motion.span>
          <motion.div className="journey-link-preview" {...entry(0.15)}><Link2 size={14} strokeWidth={1.2} /><span>{t('home.journeyDemo.invitationLink')}</span><Check size={14} strokeWidth={1.4} /></motion.div>
          <div className="journey-channels">{[MessageCircle, Mail, Send].map((Channel, index) => <motion.span key={index} {...entry(0.25 + index * 0.1)}><Channel size={15} strokeWidth={1.2} /></motion.span>)}</div>
        </div>
      ) : (
        <div className="journey-fallback"><Icon size={48} strokeWidth={1} /></div>
      )}

      <p className="journey-trial">{t('home.experienceDemo.trial')}</p>
    </div>
  )
}

export function InvitationJourney({ steps }: { steps: MarketingStep[] }) {
  const { t, i18n } = useTranslation()
  const id = useId()
  const reduced = useReducedMotion()
  const track = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLElement>(null)
  const anchor = useRef<HTMLDivElement>(null)
  const caption = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const revealed = useInView(stage, { once: true, amount: 0.45 })
  const timing = steps.map((_, index) => ({ start: index * 4500, end: (index + 1) * 4500 }))
  const timeline = useScrollTimeline({ track, content, anchor, frame: stage, resizeTarget: stage, end: caption, stages: timing, reduced })
  const active = Math.min(timeline.active, steps.length - 1)
  const current = steps[active]
  const nextLabel = t('home.scrollStory.' + (active === steps.length - 1 ? 'continue' : 'next'))

  function navigate(event: KeyboardEvent<HTMLButtonElement>, from: number) {
    let next: number
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = steps.length - 1
    else if (event.key === 'ArrowRight') next = (from + (i18n.dir() === 'rtl' ? -1 : 1) + steps.length) % steps.length
    else if (event.key === 'ArrowLeft') next = (from + (i18n.dir() === 'rtl' ? 1 : -1) + steps.length) % steps.length
    else return
    event.preventDefault()
    timeline.select(next)
    buttons.current[next]?.focus({ preventScroll: true })
  }

  if (!current) return null

  return (
    <div className="scroll-story" ref={track}>
    <section className="invitation-journey scroll-story-content" ref={content} id="home-journey" aria-labelledby={id + '-title'}>
      <div className="container-shell journey-layout">
        <motion.header className="journey-heading" initial={reduced ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.65 }}>
          <p className="journey-eyebrow">{t('home.processEyebrow')}</p>
          <h2 id={id + '-title'}>{t('home.processTitle').split('\n').map((line) => <span key={line}>{line}</span>)}</h2>
          <p className="journey-intro">{t('home.processDescription')}</p>
        </motion.header>

        <div className="journey-showcase" ref={anchor} data-scroll-driven={timeline.enabled} data-pinned={timeline.pinned} data-finished={timeline.finished}>
          <div className="journey-tabs" role="tablist" aria-label={t('home.journeyDemo.explore')}>
            {steps.map((step, index) => (
              <button key={step.id} type="button" role="tab" id={id + '-tab-' + index} aria-controls={id + '-panel'} aria-selected={index === active} tabIndex={index === active ? 0 : -1} data-complete={index < active} onClick={() => timeline.select(index)} onKeyDown={(event) => navigate(event, index)} ref={(node) => { buttons.current[index] = node }}>
                <span className="journey-step-number" aria-hidden="true">{step.number}</span>
                <span>{t('home.journeyDemo.tabs.' + step.id, { defaultValue: t(step.titleKey) })}</span>
                <JourneyTrack elapsed={timeline.elapsed} start={timing[index].start} end={timing[index].end} />
              </button>
            ))}
          </div>

          <div className="journey-panel" id={id + '-panel'} role="tabpanel" aria-labelledby={id + '-tab-' + active} data-step={current.id}>
            <div className="journey-stage" ref={stage}>
              <button className="journey-playback" type="button" onClick={timeline.next} aria-label={nextLabel} title={nextLabel}><ChevronDown aria-hidden="true" size={17} strokeWidth={1.4} /></button>
              <AnimatePresence initial={false} mode="wait">
                <motion.div className="journey-scene" key={current.id} data-scene={current.id} aria-hidden="true" initial={{ opacity: 0, y: reduced ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.3 }}>
                  <JourneyScene step={current} revealed={revealed} reduced={reduced} />
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="journey-copy">
              <div className="journey-caption" ref={caption} aria-live="polite" aria-atomic="true">
                <AnimatePresence initial={false} mode="wait">
                  <motion.div key={current.id} initial={{ opacity: 0, y: reduced ? 0 : 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.23 }}>
                    <p className="journey-caption-index" aria-hidden="true">{current.number}<span />{String(steps.length).padStart(2, '0')}</p>
                    <h3>{t(current.titleKey)}</h3>
                    <p className="journey-description">{t(current.descriptionKey)}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
              <Link className="journey-create" to="/create-invitation">{t('home.primaryCta')}<ArrowUpLeft aria-hidden="true" size={16} strokeWidth={1.4} /></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
    </div>
  )
}

