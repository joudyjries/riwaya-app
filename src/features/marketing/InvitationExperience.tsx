import { useId, useRef, type KeyboardEvent } from 'react'
import { ArrowUpLeft, CalendarDays, Check, ChevronDown, Mail, MapPin, RotateCcw, Sparkles } from 'lucide-react'
import { AnimatePresence, motion, useInView, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import envelope from '@/assets/optimized/experience/experience-envelope-720.webp'
import envelopeAvif from '@/assets/optimized/experience/experience-envelope-720.avif'
import envelopeSmall from '@/assets/optimized/experience/experience-envelope-360.webp'
import envelopeSmallAvif from '@/assets/optimized/experience/experience-envelope-360.avif'
import invitation from '@/assets/optimized/experience/experience-invitation-720.webp'
import invitationAvif from '@/assets/optimized/experience/experience-invitation-720.avif'
import invitationSmall from '@/assets/optimized/experience/experience-invitation-360.webp'
import invitationSmallAvif from '@/assets/optimized/experience/experience-invitation-360.avif'
import { ResponsiveImage } from '@/components/shared/responsive-image'
import type { MarketingStep } from '@/types/marketing'
import { experienceStages as stages } from './use-experience-timeline'
import { useScrollTimeline } from './use-scroll-timeline'
import './invitation-experience.css'

const stageIcons = { open: Mail, discover: Sparkles, respond: Check }

function TimelineTrack({ elapsed, start, end }: { elapsed: MotionValue<number>; start: number; end: number }) {
  const fill = useTransform(elapsed, [start, end], [0, 1])
  return <span className="experience-tab-track" aria-hidden="true"><motion.span style={{ scaleX: fill }} /></span>
}

interface InvitationExperienceProps {
  steps: MarketingStep[]
  previewHref?: string
}

export function InvitationExperience({ steps, previewHref }: InvitationExperienceProps) {
  const { t, i18n } = useTranslation()
  const reducedMotion = useReducedMotion()
  const track = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLElement>(null)
  const demo = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const seen = useInView(demo, { once: true, amount: 0.4 })
  const timeline = useScrollTimeline({ track, content, anchor: demo, frame: panel, resizeTarget: demo, end: demo, stages, reduced: reducedMotion })
  const { active, elapsed } = timeline
  const id = useId()
  const current = stages[active]
  const step = steps.find((item) => item.id === current.id)
  const transition = { duration: reducedMotion ? 0 : 0.35 }
  const nextLabel = t('home.scrollStory.' + (active === stages.length - 1 ? 'continue' : 'next'))

  function advance(next: number) {
    panel.current?.focus({ preventScroll: true })
    timeline.select(next)
  }

  function replay() {
    panel.current?.focus({ preventScroll: true })
    timeline.restart()
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const rtl = i18n.dir() === 'rtl'
    let next: number
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = stages.length - 1
    else if (event.key === 'ArrowRight') next = (index + (rtl ? 2 : 1)) % stages.length
    else if (event.key === 'ArrowLeft') next = (index + (rtl ? 1 : 2)) % stages.length
    else return
    event.preventDefault()
    timeline.select(next)
    tabs.current[next]?.focus({ preventScroll: true })
  }

  return (
    <div className="scroll-story" ref={track}>
    <section className="invitation-experience scroll-story-content" ref={content} id="invitation-experience" aria-labelledby={id + '-title'}>
      <div className="container-shell experience-layout">
        <motion.div
          className="experience-copy"
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.7 }}
        >
          <p className="experience-eyebrow">{t('home.interactiveEyebrow')}</p>
          <h2 id={id + '-title'}>{t('home.interactiveTitle').split('\n').map((line) => <span key={line}>{line}</span>)}</h2>
          <p className="experience-intro">{t('home.experienceDemo.intro')}</p>
        </motion.div>

        <div className="experience-demo" ref={demo} data-seen={seen} data-scroll-driven={timeline.enabled} data-pinned={timeline.pinned} data-finished={timeline.finished}>
          <div className="experience-tabs" role="tablist" aria-label={t('home.experienceDemo.journey')}>
            {stages.map(({ id: stage, start, end }, index) => {
              const Icon = stageIcons[stage]
              return <button
                type="button"
                role="tab"
                key={stage}
                ref={(node) => { tabs.current[index] = node }}
                id={id + '-tab-' + index}
                aria-controls={id + '-panel'}
                aria-selected={active === index}
                tabIndex={active === index ? 0 : -1}
                onClick={() => timeline.select(index)}
                onKeyDown={(event) => navigate(event, index)}
                data-complete={index < active}
              >
                {index < active ? <Check aria-hidden="true" size={16} /> : <Icon aria-hidden="true" size={16} />}
                <span>{t('home.experienceDemo.' + stage + 'Tab')}</span>
                <TimelineTrack elapsed={elapsed} start={start} end={end} />
              </button>
            })}
          </div>

          <div
            ref={panel}
            id={id + '-panel'}
            className="experience-stage"
            role="tabpanel"
            aria-labelledby={id + '-tab-' + active}
            tabIndex={-1}
            data-stage={current.id}
          >
            <button type="button" className="experience-playback" onClick={timeline.next} aria-label={nextLabel} title={nextLabel}>
              <ChevronDown aria-hidden="true" size={17} strokeWidth={1.5} />
            </button>
            <ResponsiveImage className="experience-paper" src={invitation} srcSet={`${invitationSmall} 360w, ${invitation} 720w`} avifSrcSet={`${invitationSmallAvif} 360w, ${invitationAvif} 720w`} sizes="(min-width: 1024px) 460px, 336px" alt="" width={720} height={720} loading="lazy" decoding="async" />
            <AnimatePresence initial={false} mode="wait">
              {active === 0 ? (
                <motion.button
                  type="button"
                  key="envelope"
                  className="experience-envelope"
                  onClick={() => advance(1)}
                  aria-label={t('home.experienceDemo.open')}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={transition}
                >
                  <ResponsiveImage src={envelope} srcSet={`${envelopeSmall} 360w, ${envelope} 720w`} avifSrcSet={`${envelopeSmallAvif} 360w, ${envelopeAvif} 720w`} sizes="(min-width: 1024px) 460px, 336px" alt="" width={720} height={720} loading="lazy" decoding="async" />
                  <span className="experience-seal-light" aria-hidden="true" />
                  <span className="experience-open-caption">
                    <span className="experience-tap">{t('home.experienceDemo.touch')}</span>
                    <span className="experience-open-label">{t('home.experienceDemo.open')}<ArrowUpLeft aria-hidden="true" size={17} strokeWidth={1.5} /></span>
                  </span>
                </motion.button>
              ) : active === 1 ? (
                <motion.div key="invitation" className="experience-letter" initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition}>
                  <p className="experience-letter-brand" lang="en" dir="ltr">RIWAYA</p>
                  <h3>{t('home.experienceDemo.letterTitle')}</h3>
                  <p className="experience-letter-copy">{t('home.experienceDemo.letterCopy')}</p>
                  <div className="experience-details">
                    <span><CalendarDays aria-hidden="true" size={15} strokeWidth={1.5} />{t('home.experienceDemo.date')}</span>
                    <span><MapPin aria-hidden="true" size={15} strokeWidth={1.5} />{t('home.experienceDemo.place')}</span>
                  </div>
                  <button className="experience-confirm" type="button" onClick={() => advance(2)}>{t('home.experienceDemo.confirm')}<Check aria-hidden="true" size={16} /></button>
                  <p className="experience-trial">{t('home.experienceDemo.trial')}</p>
                </motion.div>
              ) : (
                <motion.div key="confirmation" className="experience-letter experience-success" initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition}>
                  <span className="experience-success-icon"><Check aria-hidden="true" size={31} strokeWidth={1.2} /></span>
                  <h3>{t('home.experienceDemo.successTitle')}</h3>
                  <p className="experience-letter-copy">{t('home.experienceDemo.successCopy')}</p>
                  <button className="experience-replay" type="button" onClick={replay}><RotateCcw aria-hidden="true" size={15} />{t('home.experienceDemo.replay')}</button>
                  <p className="experience-trial">{t('home.experienceDemo.trial')}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {step && (
            <div className="experience-annotation" aria-live="polite" aria-atomic="true">
              <span className="experience-step-number" aria-hidden="true">{step.number}</span>
              <div><p className="experience-step-title">{t(step.titleKey)}</p><p className="experience-step-copy">{t(step.descriptionKey)}</p></div>
            </div>
          )}
        </div>

        <div className="experience-footer">
          {previewHref && <a className="experience-preview-link" href={previewHref}>{t('home.experienceDemo.fullPreview')}<ArrowUpLeft aria-hidden="true" size={17} strokeWidth={1.5} /></a>}
          <Link className="experience-learn" to="/templates">{t('common.learnMore')}<ArrowUpLeft aria-hidden="true" size={16} strokeWidth={1.5} /></Link>
        </div>
      </div>
    </section>
    </div>
  )
}
