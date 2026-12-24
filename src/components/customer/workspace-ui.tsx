import { CalendarHeart, Check, ChevronLeft, Copy, ExternalLink, Feather, Heart, Share2, Sparkles, X } from 'lucide-react'
import { animate, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ResponsiveImage } from '@/components/shared/responsive-image'
import { SeoMeta } from '@/components/shared'
import envelopeLarge from '@/assets/optimized/experience/experience-envelope-720.webp'
import envelopeLargeAvif from '@/assets/optimized/experience/experience-envelope-720.avif'
import envelopeSmall from '@/assets/optimized/experience/experience-envelope-360.webp'
import envelopeSmallAvif from '@/assets/optimized/experience/experience-envelope-360.avif'
import { occasionArt } from '@/features/marketing/occasion-art'
import { galleryDesigns } from '@/features/templates/gallery-designs'
import { galleryImageSources } from '@/features/templates/image-sources'
import { canShareInvitation, daysToEvent } from '@/features/customer/dashboard-calculations'
import { useCustomerWorkspace, useDashboardTranslation, useOccasionClock } from '@/features/customer/use-customer-workspace'
import type { CustomerEvent } from '@/features/customer/dashboard-types'
import { invitationPublicUrl } from '@/features/customer/exports/invitation-actions'
import { copyText } from '@/features/customer/exports/download'

let sheetLocks = 0
let previousBodyOverflow = ''

export function CustomerBrand({ compact = false }: { compact?: boolean }) {
  const { t } = useDashboardTranslation()
  return <Link to="/dashboard" aria-label={t('brand')} className={`cw-brand${compact ? ' cw-brand--compact' : ''}`}><span className="home-crest" aria-hidden="true" /><span className="home-wordmark" aria-hidden="true" /></Link>
}
export function CustomerSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const closeRef = useRef(onClose)
  const { t } = useDashboardTranslation()
  const reduce = useReducedMotion()
  useEffect(() => { closeRef.current = onClose }, [onClose])
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || !open) return
    if (sheetLocks === 0) previousBodyOverflow = document.body.style.overflow
    sheetLocks++
    document.body.style.overflow = 'hidden'
    const previousFocus = document.activeElement as HTMLElement | null
    dialog.showModal()
    return () => { dialog.close(); sheetLocks = Math.max(0, sheetLocks - 1); if (!sheetLocks) document.body.style.overflow = previousBodyOverflow; if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true }) }
  }, [open])
  const trapFocus = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return
    const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((element) => !element.matches(':disabled') && element.getClientRects().length > 0)
    const first = focusable[0], last = focusable.at(-1)
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
  }
  return <dialog ref={ref} className="cw-modal" aria-label={title} onKeyDown={trapFocus} onCancel={(event) => { event.preventDefault(); closeRef.current() }} onClick={(event) => { if (event.target === event.currentTarget) closeRef.current() }}><motion.div className="cw-sheet" initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24 }} key={String(open)}><div className="cw-sheet-handle" aria-hidden="true" /><header className="cw-sheet-heading"><h2>{title}</h2><button className="cw-icon" type="button" onClick={onClose} aria-label={t('close')}><X size={20} /></button></header>{open && children}</motion.div></dialog>
}
export function PageHeading({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return <><SeoMeta title={`${title} | RIWAYA`} description={description ?? title} /><div className="cw-page-heading"><div><p className="cw-eyebrow">RIWAYA <span>/</span> <span className="cw-eyebrow-label">{title}</span></p><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="cw-actions">{actions}</div>}</div></>
}
export function SectionHeading({ title, to, label, ornament = false }: { title: string; to?: string; label?: string; ornament?: boolean }) {
  return <div className="cw-section-heading"><div className="cw-section-title-group"><h2>{title}</h2>{ornament && <span className="cw-heading-ornament" aria-hidden="true"><svg width="46" height="12" viewBox="0 0 46 12" fill="none"><path d="M1 6H18" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity=".55" /><path d="M23 1.5L25.2 4.8L28.5 6L25.2 7.2L23 10.5L20.8 7.2L17.5 6L20.8 4.8L23 1.5Z" fill="currentColor" /><path d="M28 6H45" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity=".55" /></svg></span>}</div>{to && <Link className="cw-text-link" to={to}>{label}<ChevronLeft size={14} className="cw-directional" /></Link>}</div>
}
export function SidebarOrnament() {
  return <svg width="112" height="22" viewBox="0 0 112 22" fill="none" aria-hidden="true"><path d="M4 13C15 13 21 5 31 5C39 5 44 12 56 12C68 12 73 5 81 5C91 5 97 13 108 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /><path d="M18 16C26 16 32 10 41 10C47 10 51 15 56 19C61 15 65 10 71 10C80 10 86 16 94 16" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity=".68" /><circle cx="56" cy="6" r="2.2" fill="currentColor" /></svg>
}
export function EnvelopeFlap({ compact = false }: { compact?: boolean }) {
  return <span className={`cw-envelope-chrome${compact ? ' cw-envelope-chrome--compact' : ''}`} aria-hidden="true"><svg className="cw-envelope-flap" viewBox="0 0 100 36" preserveAspectRatio="none"><polygon className="cw-envelope-flap-fill" points="0,0 100,0 50,32" /><polyline className="cw-envelope-flap-shadow" points="0,1.5 50,33.5 100,1.5" fill="none" vectorEffect="non-scaling-stroke" /><polyline className="cw-envelope-flap-line" points="0,0 50,32 100,0" fill="none" vectorEffect="non-scaling-stroke" /></svg><span className="cw-envelope-seal" /></span>
}
export function EmptyState({ title, description, children, icon }: { title: string; description?: string; children?: ReactNode; icon?: ReactNode }) {
  return <div className="cw-empty"><span className="cw-empty-icon">{icon ?? <Feather size={25} strokeWidth={1.2} />}</span><h2>{title}</h2>{description && <p>{description}</p>}{children}</div>
}
export function WorkspaceState() {
  const { loading, error, retry } = useCustomerWorkspace()
  const { t } = useDashboardTranslation()
  if (loading) return <div className="cw-skeleton-layout" role="status" aria-label={t('loading')}><span className="sr-only">{t('loading')}</span><div className="cw-skeleton cw-skeleton-heading" /><div className="cw-skeleton cw-skeleton-cover" /><div className="cw-stats">{[1, 2, 3, 4].map((id) => <div key={id} className="cw-skeleton cw-skeleton-stat" />)}</div><div className="cw-skeleton cw-skeleton-cover" /></div>
  if (error) return <EmptyState title={t('error')} description={t('errorHint')}><button type="button" className="cw-button cw-button--gold" onClick={retry}>{t('retry')}</button><Link className="cw-text-link" to="/dashboard/invitations">{t('invitations')}</Link></EmptyState>
  return <EmptyState title={t('noInvitations')} description={t('noInvitationsHint')} icon={<CalendarHeart size={26} strokeWidth={1.1} />}><Link to="/templates" className="cw-button cw-button--gold">{t('browseTemplates')}</Link></EmptyState>
}
export function EventCover({ invitation, className = '', eager = false, sizes = '(min-width: 1024px) 600px, 100vw' }: { invitation: CustomerEvent; className?: string; eager?: boolean; sizes?: string }) {
  const { t } = useDashboardTranslation()
  const [failed, setFailed] = useState(false)
  const design = galleryDesigns.find((item) => item.id === invitation.coverId)
  return <div className={`cw-cover ${className}`}>{design && !failed ? <ResponsiveImage {...galleryImageSources(design)} width={design.width} height={design.height} sizes={sizes} defer={!eager} onError={() => setFailed(true)} alt="" /> : <div className="cw-cover-fallback"><span className="home-crest" aria-hidden="true" /><span>{t('coverFallback')}</span></div>}</div>
}
export function StatusBadge({ status }: { status: CustomerEvent['status'] }) {
  const { t } = useDashboardTranslation()
  return <span className={`cw-status cw-status--${status}`}><span aria-hidden="true" />{t(`status.${status}`)}</span>
}
export function AnimatedNumber({ value }: { value: number }) {
  const { number } = useDashboardTranslation()
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(0)
  const previous = useRef(0)
  useEffect(() => {
    const from = previous.current
    if (reduce || from === value) return
    const animation = animate(from, value, { duration: .26, onUpdate: (next) => { previous.current = next; setDisplay(Math.round(next)) } })
    return () => animation.stop()
  }, [value, reduce])
  return <span className="cw-number" title={number(value)}>{number(reduce ? value : display, Math.abs(value) >= 10000 ? { notation: 'compact', maximumFractionDigits: 1 } : undefined)}</span>
}
export function InvitationActions({ invitation, compact = false }: { invitation: CustomerEvent; compact?: boolean }) {
  const { t, language } = useDashboardTranslation()
  const { notify } = useCustomerWorkspace()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  const available = canShareInvitation(invitation)
  const address = invitationPublicUrl(invitation.slug ?? '')
  const url = address.url
  const copy = async () => {
    if (!available) return
    try { await copyText(url); setCopied(true); notify(t(address.local ? 'p2.localCopied' : 'copied')); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 2200) } catch { notify(t('copyFailed')) }
  }
  const share = async () => {
    if (!available || !address.shareable) return
    if (!navigator.share) { await copy(); return }
    try { await navigator.share({ title: invitation.event.title[language], url }) } catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) notify(t('shareFailed')) }
  }
  return <div className={`cw-invitation-actions${compact ? ' cw-invitation-actions--compact' : ''}`}>
    {available ? <Link className="cw-button cw-button--gold" to={`/invite/${invitation.slug}`} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} strokeWidth={1.5} />{t('preview')}</Link> : <button className="cw-button" disabled title={t('unavailable')} type="button"><ExternalLink size={15} />{t('preview')}</button>}
    <button className="cw-icon" type="button" disabled={!available} aria-label={copied ? t('copied') : t('copy')} title={t('copy')} onClick={() => void copy()}>{copied ? <Check size={18} /> : <Copy size={18} strokeWidth={1.4} />}</button>
    <button className="cw-icon" type="button" disabled={!available || !address.shareable} aria-label={t('share')} title={address.local ? t('p2.localQr') : t('share')} onClick={() => void share()}><Share2 size={18} strokeWidth={1.4} /></button>
    {address.local && !compact && <p className="cw-note">{t('p2.developmentLink')}</p>}
    {!available && !compact && <p className="cw-note">{t('unavailable')}</p>}
  </div>
}
export function FeaturedInvitation({ invitation }: { invitation: CustomerEvent }) {
  const { t, date, language, number } = useDashboardTranslation()
  const now = useOccasionClock()
  const days = daysToEvent(invitation.event.date, new Date(now))
  const upcoming = days >= 0 && invitation.status !== 'archived'
  const bannerArt = invitation.category === 'wedding'
    ? { small: envelopeSmall, large: envelopeLarge, avifSmall: envelopeSmallAvif, avifLarge: envelopeLargeAvif }
    : occasionArt[invitation.category] ?? { small: envelopeSmall, large: envelopeLarge, avifSmall: envelopeSmallAvif, avifLarge: envelopeLargeAvif }
  const ringRadius = 56
  const ringCircumference = 2 * Math.PI * ringRadius
  const progressRatio = !upcoming ? 0 : days === 0 ? 1 : Math.max(0.18, Math.min(0.88, 1 - Math.min(days, 90) / 105))
  const strokeDashoffset = ringCircumference * (1 - progressRatio)
  const countdownCaption = !upcoming ? t('pastEvent') : days === 0 ? (language === 'ar' ? 'اليوم موعد مناسبتك' : 'Event day') : t('daysLabel')

  return <div className="cw-hero-row">
    <section className="cw-featured" aria-label={invitation.event.title[language]}>
      <div className="cw-featured-art" aria-hidden="true">
        <ResponsiveImage
          src={bannerArt.small}
          srcSet={`${bannerArt.small} 360w, ${bannerArt.large} 720w`}
          avifSrcSet={`${bannerArt.avifSmall} 360w, ${bannerArt.avifLarge} 720w`}
          sizes="(min-width: 1024px) 270px, (min-width: 640px) 210px, 100vw"
          width={720}
          height={720}
          alt=""
        />
      </div>
      <div className="cw-featured-content">
        <div className="cw-featured-top">
          <StatusBadge status={invitation.status} />
          <span className="cw-eyebrow"><CalendarHeart size={13} strokeWidth={1.5} />{t(`category.${invitation.category}`)}</span>
        </div>
        <div className="cw-featured-details">
          <h2>{invitation.event.title[language]}</h2>
          <p className="cw-featured-date"><CalendarHeart size={14} strokeWidth={1.5} aria-hidden="true" /><span>{date(invitation.event.date, { weekday: 'long', year: undefined })}</span></p>
        </div>
        <InvitationActions invitation={invitation} compact />
      </div>
    </section>
    <aside className="cw-countdown-card" aria-label={upcoming ? t('days', { count: days }) : t('pastEvent')}>
      <div className="cw-countdown-ring">
        <svg viewBox="0 0 132 132" aria-hidden="true">
          <defs>
            <linearGradient id="cwCountdownGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FCEAC7" />
              <stop offset="55%" stopColor="#F4D9A4" />
              <stop offset="100%" stopColor="#C5A16A" />
            </linearGradient>
          </defs>
          <circle className="cw-countdown-track" cx="66" cy="66" r={ringRadius} />
          {upcoming && <circle className="cw-countdown-progress" cx="66" cy="66" r={ringRadius} strokeDasharray={ringCircumference} strokeDashoffset={strokeDashoffset} />}
        </svg>
        <div className="cw-countdown-center">
          <strong className="cw-number">{upcoming ? number(days) : '—'}</strong>
          <span>{countdownCaption}</span>
        </div>
      </div>
    </aside>
  </div>
}

export function StationeryDetail() { return <span className="cw-stationery-detail" aria-hidden="true"><span /><Sparkles size={13} strokeWidth={1} /><span /></span> }
export function SmallHeart({ filled }: { filled: boolean }) { return <Heart size={18} strokeWidth={1.4} fill={filled ? 'currentColor' : 'none'} /> }
