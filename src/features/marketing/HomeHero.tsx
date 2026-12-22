import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { gsap } from 'gsap'
import { ArrowLeft, ChevronDown, Feather, Pause, Play } from 'lucide-react'
import { useInView } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import moonlight from '@/assets/optimized/hero-1402.webp'
import moonlightSmall from '@/assets/optimized/hero-480.webp'
import moonlightMedium from '@/assets/optimized/hero-800.webp'
import moonlightAvif from '@/assets/optimized/hero-1402.avif'
import moonlightSmallAvif from '@/assets/optimized/hero-480.avif'
import moonlightMediumAvif from '@/assets/optimized/hero-800.avif'
import { ResponsiveImage } from '@/components/shared/responsive-image'
import { useGsapEntrance } from '@/hooks/use-gsap-entrance'
import './home-hero.css'

function Flourish() {
  return (
    <svg aria-hidden="true" viewBox="0 0 76 16" fill="none" stroke="currentColor">
      <path d="M1 8h42c10 0 13-7 20-6-3 5-9 6-14 6 8 0 9 6 14 6M45 8h22" />
      <path d="M67 8q4 0 4-5 0 5 5 5-5 0-5 5 0-5-4-5Z" fill="currentColor" />
    </svg>
  )
}

function HeroTitle({ title, animate }: { title: string; animate: boolean }) {
  const [ink, setInk] = useState<string | null>(null)

  useLayoutEffect(() => {
    if (!animate || !Intl.Segmenter) return

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      // One grapheme keeps each Arabic vowel mark attached to its letter.
      const segments = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
      const letters = Array.from(segments.segment(title), ({ segment }) => segment)
      const lineBreak = letters.indexOf('\n') + 1
      const pen = { count: 0 }
      const draw = () => setInk(letters.slice(0, Math.round(pen.count)).join(''))

      const intro = gsap.timeline()
      intro.to(pen, { count: letters.length, duration: 1.65, ease: 'none', onUpdate: draw })
      const rewrite = gsap.timeline({ repeat: -1, defaults: { ease: 'none', onUpdate: draw } })
      rewrite.to(pen, { count: lineBreak, duration: 0.6 }, 4.5)
        .to(pen, { count: letters.length, duration: 1 }, '+=0.12')
      intro.add(rewrite)

      return () => setInk(null)
    })

    return () => media.revert()
  }, [animate, title])

  const written = (ink ?? title).split('\n')
  return (
    <h1 id="hero-title" className="hero-title" aria-label={title.replace('\n', ' ')}>
      {title.split('\n').map((line, index) => (
        <span key={line} className="hero-line" data-line={line} aria-hidden="true">
          <span className="hero-ink" data-writing={written[index] !== undefined && written[index] !== line}>
            {written[index]}
          </span>
        </span>
      ))}
    </h1>
  )
}

function InvitationScene({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  const { t } = useTranslation()
  const light = useRef<HTMLDivElement>(null)

  function illuminate(event: PointerEvent<HTMLDivElement>) {
    if (paused) return
    if (event.type === 'pointerenter' && event.pointerType !== 'mouse') return
    if (event.type === 'pointerdown' && event.pointerType === 'mouse') return
    light.current?.getAnimations({ subtree: true }).forEach((animation) => {
      animation.currentTime = 0
    })
  }

  return (
    <div className="hero-art">
      <div className="hero-scene" onPointerEnter={illuminate} onPointerDown={illuminate}>
        <ResponsiveImage
          src={moonlight}
          srcSet={`${moonlightSmall} 480w, ${moonlightMedium} 800w, ${moonlight} 1402w`}
          avifSrcSet={`${moonlightSmallAvif} 480w, ${moonlightMediumAvif} 800w, ${moonlightAvif} 1402w`}
          sources={[
            { media: '(max-width: 767px), (max-height: 480px)', type: 'image/avif', srcSet: `${moonlightSmallAvif} 480w, ${moonlightMediumAvif} 800w` },
            { media: '(max-width: 767px), (max-height: 480px)', type: 'image/webp', srcSet: `${moonlightSmall} 480w, ${moonlightMedium} 800w` },
          ]}
          sizes="(max-width: 767px) 100vw, (max-width: 1440px) 57vw, 820px"
          width={1402}
          height={1122}
          alt={t('home.heroImageAlt')}
          fetchPriority="high"
          defer={false}
        />
        <div className="hero-light" aria-hidden="true" ref={light}>
          <span className="hero-seal" />
          <span className="hero-lantern" />
          <span className="hero-reflection" />
          <span className="hero-glint" />
          <span className="hero-glint hero-rim" />
          <span className="hero-dust" />
        </div>
      </div>
      <button
        className="hero-motion"
        type="button"
        onClick={onToggle}
        aria-label={t(paused ? 'home.playMotion' : 'home.pauseMotion')}
      >
        {paused ? <Play aria-hidden="true" size={14} /> : <Pause aria-hidden="true" size={14} />}
      </button>
    </div>
  )
}

export function HomeHero() {
  const { t } = useTranslation()
  const copy = useGsapEntrance<HTMLDivElement>('.hero-eyebrow, .hero-title, .hero-intro')
  const [paused, setPaused] = useState(false)
  const inView = useInView(copy, { initial: true })
  const animate = inView && !paused

  return (
    <section className="home-hero" id="home-hero" aria-labelledby="hero-title" data-animated={animate}>
      <div className="hero-layout">
        <InvitationScene paused={paused} onToggle={() => setPaused(!paused)} />
        <div className="hero-copy" ref={copy}>
          <p className="hero-eyebrow"><Flourish />{t('home.eyebrow')}<Flourish /></p>
          <HeroTitle title={t('home.title')} animate={animate} />
          <p className="hero-intro">{t('home.heroIntro')}</p>
          <div className="hero-actions">
            <Link className="hero-create" to="/create-invitation">
              <Feather aria-hidden="true" size={18} strokeWidth={1.6} />
              {t('home.primaryCta')}
            </Link>
            <Link className="hero-browse" to="/templates">
              {t('home.secondaryCta')}
              <ArrowLeft aria-hidden="true" size={18} strokeWidth={1.6} />
            </Link>
          </div>
        </div>
      </div>
      <a className="hero-next" href="#occasions" aria-label={t('home.occasionsTitle')}>
        <ChevronDown aria-hidden="true" size={21} strokeWidth={1.5} />
      </a>
    </section>
  )
}
