import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarDays, Check, Clock3, Copy, ExternalLink, Gift, Heart, Link2, LoaderCircle, MapPin, Pause, Play, QrCode, Send, Share2, Sparkles, VolumeX } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button, Input, Textarea, Modal } from '@/components/ui'
import { useMediaQuery } from '@/hooks/use-media-query'
import { getLocalizedText } from '@/lib/localization'
import '../interaction-copy'
import { trackInvitationEvent } from '@/services/mock-interactions.service'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { copyText, downloadBlob } from '@/features/customer/exports/download'
import { createCalendarFile } from '@/features/customer/exports/invitation-actions'
import { checkInInvitationGuest, submitInvitationGuestbook, submitInvitationRsvp } from '@/services/invitation-engine.service'
import type { InvitationOpeningEffect } from '@/types/invitation'
import type { InvitationEvent, InvitationGuestView, InvitationRenderData, InvitationVisualTokens } from '@/types/invitation-engine'

export interface InvitationSectionProps {
  data: InvitationRenderData
  tokens: InvitationVisualTokens
  guest?: InvitationGuestView
  token?: string
  preview?: boolean
}

function local(value: { ar: string; en: string }, language: string) {
  return getLocalizedText(value, language)
}

function SectionFrame({ children, tokens, dark = false, className = '' }: { children: ReactNode; tokens: InvitationVisualTokens; dark?: boolean; className?: string }) {
  return <section className={`relative mx-auto w-full max-w-3xl overflow-hidden px-5 py-14 sm:px-8 sm:py-20 ${dark ? tokens.surfaceClass : 'bg-white/70'} ${className}`}><div aria-hidden="true" className={`pointer-events-none absolute inset-3 rounded-[1.4rem] border opacity-40 ${dark ? 'border-white/10' : 'border-brand-primary/10'}`} style={{ borderColor: tokens.accentHex }} /><div className="relative">{children}</div></section>
}

function SectionHeading({ eyebrow, title, tokens, dark = false }: { eyebrow: string; title: string; tokens: InvitationVisualTokens; dark?: boolean }) {
  return <div className="mx-auto max-w-xl text-center"><p className="text-[0.7rem] font-bold uppercase tracking-[0.28em]" style={{ color: tokens.accentHex }}>{eyebrow}</p><h2 className={`mt-4 text-3xl leading-tight sm:text-5xl ${tokens.headingClass} ${dark ? 'text-ivory' : 'text-brand-dark'}`}>{title}</h2></div>
}

export function OpeningExperience({ data, tokens, onOpen }: InvitationSectionProps & { onOpen: () => void }) {
  const { t } = useTranslation()
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [opened, setOpened] = useState(data.theme.openingEffect === 'none' || reducedMotion)
  const [muted, setMuted] = useState(true)
  if (opened || reducedMotion || data.theme.openingEffect === 'none') return null
  const effect: InvitationOpeningEffect = data.theme.openingEffect
  const title = data.theme.customTexts.openingLabel || local(data.event.title, data.theme.language)
  const open = () => {
    setMuted(false)
    setOpened(true)
    onOpen()
  }
  return <div className={`fixed inset-0 z-50 grid place-items-center px-5 ${effect === 'fade' ? 'animate-in fade-in duration-700' : ''}`} role="dialog" aria-modal="true" aria-label={t('invitationEngine.opening.ariaLabel')} style={{ backgroundColor: '#21192D' }}>
    <div className="absolute inset-5 rounded-[2rem] border opacity-50" style={{ borderColor: tokens.accentHex }} />
    <div className="relative w-full max-w-md text-center text-ivory">
      <div className="mx-auto mb-8 grid size-20 place-items-center rounded-full border" style={{ borderColor: tokens.accentHex, color: tokens.accentHex }}><Gift size={28} /></div>
      <p className="text-xs font-bold uppercase tracking-[0.28em]" style={{ color: tokens.accentSoftHex }}>{t('invitationEngine.opening.eyebrow')}</p>
      <h1 className={`mt-5 text-5xl leading-tight ${tokens.headingClass}`}>{title}</h1>
      <p className="mt-4 text-sm leading-7 text-ivory/60">{t(`invitationEngine.opening.effects.${effect}`)}</p>
      <div className="mt-9 flex flex-wrap justify-center gap-3"><Button variant="gold" onClick={open} leadingIcon={<Sparkles size={16} />}>{t('invitationEngine.opening.open')}</Button><button className="rounded-full px-4 py-3 text-sm font-bold text-ivory/55 transition hover:text-ivory" type="button" onClick={() => { setOpened(true); onOpen() }}>{t('invitationEngine.opening.skip')}</button></div>
      <p className="mt-7 flex items-center justify-center gap-2 text-xs text-ivory/40"><VolumeX size={14} />{muted ? t('invitationEngine.music.tapToPlay') : t('invitationEngine.music.ready')}</p>
    </div>
  </div>
}

export function EventHero({ data, tokens, guest }: InvitationSectionProps) {
  const { i18n, t } = useTranslation()
  const title = local(data.event.title, data.theme.language || i18n.language)
  return <section className={`relative isolate min-h-[86vh] overflow-hidden ${tokens.shellClass}`}><div aria-hidden="true" className="editorial-grid absolute inset-0 opacity-20" /><div aria-hidden="true" className="absolute -end-24 top-12 size-72 rounded-full blur-3xl" style={{ backgroundColor: `${tokens.accentHex}35` }} /><div className="relative mx-auto flex min-h-[86vh] max-w-4xl flex-col items-center justify-center px-5 py-28 text-center sm:px-8"><p className="text-[0.7rem] font-bold uppercase tracking-[0.32em]" style={{ color: tokens.accentSoftHex }}>{t('invitationEngine.hero.eyebrow')}</p><div className="my-8 grid size-20 place-items-center rounded-full border" style={{ borderColor: tokens.accentHex, color: tokens.accentHex }}><Heart size={25} /></div><p className="text-sm text-ivory/60">{local(data.event.hostNames, data.theme.language || i18n.language)}</p><h1 className={`mt-4 max-w-3xl text-5xl leading-[1.05] sm:text-8xl ${tokens.headingClass}`}>{title}</h1><div className="my-8 h-px w-20" style={{ backgroundColor: tokens.accentHex }} />{guest ? <GuestGreeting data={data} guest={guest} tokens={tokens} /> : <p className="mx-auto max-w-xl text-base leading-8 text-ivory/65">{local(data.event.invitationText, data.theme.language || i18n.language)}</p>}<div className="mt-10 flex flex-wrap justify-center gap-3 text-sm text-ivory/65"><span className="inline-flex items-center gap-2"><CalendarDays size={15} style={{ color: tokens.accentHex }} />{data.event.date}</span><span className="inline-flex items-center gap-2"><Clock3 size={15} style={{ color: tokens.accentHex }} />{data.event.time}</span><span className="inline-flex items-center gap-2"><MapPin size={15} style={{ color: tokens.accentHex }} />{local(data.event.venue, data.theme.language || i18n.language)}</span></div></div></section>
}

export function GuestGreeting({ data, guest, tokens }: { data: InvitationRenderData; guest: InvitationGuestView; tokens: InvitationVisualTokens }) {
  const { t } = useTranslation()
  return <div className="mx-auto mt-5 max-w-xl rounded-card border px-5 py-4 text-sm leading-7 text-ivory/80" style={{ borderColor: `${tokens.accentHex}70`, backgroundColor: `${tokens.accentHex}12` }}><p className="font-bold" style={{ color: tokens.accentSoftHex }}>{t('invitationEngine.guest.personalGreeting', { name: guest.name })}</p><p className="mt-1 text-ivory/60">{t('invitationEngine.guest.plusOne', { count: guest.plusOneAllowed })}</p>{guest.message && <p className="mt-2 text-ivory/70">{guest.message}</p>}{data.accessMode === 'personal' && <p className="mt-2 text-xs text-ivory/40">{t('invitationEngine.guest.privateLink')}</p>}</div>
}

export function InvitationMessage({ data, tokens }: InvitationSectionProps) {
  const { i18n, t } = useTranslation()
  return <SectionFrame tokens={tokens}><SectionHeading eyebrow={t('invitationEngine.message.eyebrow')} title={t('invitationEngine.message.title')} tokens={tokens} /><p className="mx-auto mt-8 max-w-xl text-center text-lg leading-9 text-brand-primary/70">{local(data.event.invitationText, data.theme.language || i18n.language)}</p></SectionFrame>
}

function dateTimeValue(data: InvitationEvent) {
  return new Date(`${data.date}T${data.time}:00`).getTime()
}

export function CountdownTimer({ data, tokens }: InvitationSectionProps) {
  const { t } = useTranslation()
  const [now, setNow] = useState<number>()
  useEffect(() => {
    const update = () => setNow(Date.now())
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [])
  if (!now) return null
  const remaining = Math.max(0, dateTimeValue(data.event) - now)
  const seconds = Math.floor(remaining / 1000)
  const values = [Math.floor(seconds / 86400), Math.floor((seconds % 86400) / 3600), Math.floor((seconds % 3600) / 60), seconds % 60]
  const labels = [t('invitationEngine.countdown.days'), t('invitationEngine.countdown.hours'), t('invitationEngine.countdown.minutes'), t('invitationEngine.countdown.seconds')]
  return <SectionFrame tokens={tokens} dark><SectionHeading eyebrow={t('invitationEngine.countdown.eyebrow')} title={t('invitationEngine.countdown.title')} tokens={tokens} dark /><div className="mx-auto mt-9 grid max-w-xl grid-cols-4 gap-2 sm:gap-4">{values.map((value, index) => <div className="rounded-card border border-white/10 px-2 py-4 text-center" key={labels[index]}><p className="font-display text-3xl text-ivory sm:text-5xl">{String(value).padStart(2, '0')}</p><p className="mt-2 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ivory/45">{labels[index]}</p></div>)}</div></SectionFrame>
}

export function EventDetails({ data, tokens }: InvitationSectionProps) {
  const { i18n, t } = useTranslation()
  const items = [[CalendarDays, t('invitationEngine.details.date'), data.event.date], [Clock3, t('invitationEngine.details.time'), data.event.time], [MapPin, t('invitationEngine.details.venue'), local(data.event.venue, data.theme.language || i18n.language)], [Link2, t('invitationEngine.details.address'), local(data.event.address, data.theme.language || i18n.language)]] as const
  return <SectionFrame tokens={tokens}><SectionHeading eyebrow={t('invitationEngine.details.eyebrow')} title={t('invitationEngine.details.title')} tokens={tokens} /><div className="mx-auto mt-9 grid max-w-2xl gap-3 sm:grid-cols-2">{items.map(([Icon, label, value]) => <div className="rounded-card border border-brand-primary/10 bg-white/70 p-5" key={label}><Icon size={18} style={{ color: tokens.accentHex }} /><p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-brand-primary/45">{label}</p><p className="mt-2 text-base font-bold text-brand-dark">{value}</p></div>)}</div></SectionFrame>
}

export function EventTimeline({ data, tokens }: InvitationSectionProps) {
  const { i18n, t } = useTranslation()
  if (data.event.timeline.length === 0) return null
  return <SectionFrame tokens={tokens} dark><SectionHeading eyebrow={t('invitationEngine.timeline.eyebrow')} title={t('invitationEngine.timeline.title')} tokens={tokens} dark /><div className="mx-auto mt-10 max-w-xl space-y-0">{data.event.timeline.map((item, index) => <div className="relative flex gap-5 pb-9 last:pb-0" key={item.id}><div className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full border text-sm font-bold" style={{ borderColor: tokens.accentHex, color: tokens.accentHex, backgroundColor: '#21192D' }}>{index + 1}</div>{index < data.event.timeline.length - 1 && <span className="absolute start-5 top-10 h-full w-px bg-white/15" /> }<div><p className="text-sm font-bold" style={{ color: tokens.accentSoftHex }}>{item.time}</p><h3 className="mt-1 text-xl text-ivory">{local(item.title, data.theme.language || i18n.language)}</h3><p className="mt-2 text-sm leading-7 text-ivory/55">{local(item.description, data.theme.language || i18n.language)}</p></div></div>)}</div></SectionFrame>
}

export function PhotoGallery({ data, tokens, preview }: InvitationSectionProps) {
  const { i18n, t } = useTranslation()
  const [selectedImage, setSelectedImage] = useState<number | null>(null)
  const images = data.media.filter((item) => item.kind === 'image')
  if (images.length === 0) return null
  return <><SectionFrame tokens={tokens}><SectionHeading eyebrow={t('invitationEngine.gallery.eyebrow')} title={t('invitationEngine.gallery.title')} tokens={tokens} /><div className="mt-9 grid gap-3 sm:grid-cols-2">{images.map((image, index) => <figure className={`${index === 0 ? 'sm:row-span-2' : ''} overflow-hidden rounded-card border border-brand-primary/10 bg-brand-primary/5`} key={image.id} role="button" tabIndex={0} aria-label={t('invitationInteractions:image')} onClick={() => { setSelectedImage(index); void trackInvitationEvent(data.id, 'gallery_opened', { preview, mode: data.accessMode }) }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedImage(index); void trackInvitationEvent(data.id, 'gallery_opened', { preview, mode: data.accessMode }) } }}><img className={`w-full object-cover transition duration-500 hover:scale-[1.02] ${index === 0 ? 'aspect-[4/5]' : 'aspect-[4/3]'}`} src={image.url} alt={local(image.alt, data.theme.language || i18n.language)} loading="lazy" /></figure>)}</div></SectionFrame><Modal open={selectedImage !== null} onClose={() => setSelectedImage(null)} title={t('invitationEngine.gallery.title')} className="max-w-3xl">{selectedImage !== null && <img className="mx-auto max-h-[75dvh] w-auto max-w-full object-contain" src={images[selectedImage].url} alt={local(images[selectedImage].alt, data.theme.language)} />}</Modal></>
}

export function VideoSection({ data, tokens, preview }: InvitationSectionProps) {
  const { t } = useTranslation()
  const video = data.media.find((item) => item.kind === 'video')
  if (!video) return null
  return <SectionFrame tokens={tokens} dark><SectionHeading eyebrow={t('invitationEngine.video.eyebrow')} title={t('invitationEngine.video.title')} tokens={tokens} dark /><video onPlay={() => void trackInvitationEvent(data.id, 'video_played', { preview, mode: data.accessMode })} className="mt-9 w-full rounded-card" controls preload="metadata"><source src={video.url} type={video.mimeType} /></video></SectionFrame>
}

export function MusicPlayer({ data, tokens, preview }: InvitationSectionProps) {
  const { t } = useTranslation()
  const audio = data.media.find((item) => item.kind === 'audio')
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  if (!audio) return null
  const toggle = async () => {
    if (!audioRef.current) return
    if (playing) { audioRef.current.pause(); setPlaying(false); return }
    try { await audioRef.current.play(); setPlaying(true) } catch { setPlaying(false) }
  }
  return <div className="fixed bottom-5 end-5 z-30"><audio ref={audioRef} onPlay={() => void trackInvitationEvent(data.id, 'music_played', { preview, mode: data.accessMode })} loop onEnded={() => setPlaying(false)}><source src={audio.url} type={audio.mimeType} /></audio><button className="grid size-12 place-items-center rounded-full border text-brand-dark shadow-lift transition hover:scale-105" type="button" onClick={toggle} aria-label={playing ? t('invitationEngine.music.pause') : t('invitationEngine.music.play')} style={{ backgroundColor: tokens.accentHex, borderColor: tokens.accentSoftHex }}>{playing ? <Pause size={18} /> : <Play size={18} />}</button></div>
}

export function LocationMap({ data, tokens, preview }: InvitationSectionProps) {
  const { i18n, t } = useTranslation()
  if (!data.event.mapUrl) return null
  return <SectionFrame tokens={tokens}><SectionHeading eyebrow={t('invitationEngine.location.eyebrow')} title={t('invitationEngine.location.title')} tokens={tokens} /><div className="mt-9 overflow-hidden rounded-card border border-brand-primary/10 bg-brand-primary/5"><div className="grid min-h-44 place-items-center bg-brand-primary/5 p-8 text-center"><MapPin size={24} style={{ color: tokens.accentHex }} /><p className="mt-3 text-sm text-brand-primary/60">{t('invitationEngine.location.mapHint')}</p></div><div className="flex flex-wrap items-center justify-between gap-3 p-4"><p className="text-sm font-bold text-brand-dark">{local(data.event.address, data.theme.language || i18n.language)}</p><a className="button button-outline button-sm" onClick={() => void trackInvitationEvent(data.id, 'map_clicked', { preview, mode: data.accessMode })} href={data.event.mapUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} />{t('invitationEngine.location.openMap')}</a></div></div></SectionFrame>
}

export function AddToCalendar({ data, tokens, preview }: InvitationSectionProps) {
  const { t } = useTranslation()
  const download = () => {
    void trackInvitationEvent(data.id, 'calendar_clicked', { preview, mode: data.accessMode })
    const content = createCalendarFile(data.id, data.event, data.theme.language === 'en' ? 'en' : 'ar')
    downloadBlob(new Blob([content], { type: 'text/calendar;charset=utf-8' }), 'riwaya-invitation.ics')
  }
  return <div className="mx-auto flex max-w-3xl justify-center px-5 pb-14 sm:px-8"><Button variant="outline" onClick={download} leadingIcon={<CalendarDays size={16} />} style={{ borderColor: tokens.accentHex, color: tokens.accentHex }}>{t('invitationEngine.calendar.add')}</Button></div>
}

export function RsvpForm({ data, tokens, guest, token, preview = false }: InvitationSectionProps) {
  const { t } = useTranslation()
  const [name, setName] = useState(guest?.name ?? '')
  const [response, setResponse] = useState<'attending' | 'declined' | 'maybe'>(guest?.response === 'declined' || guest?.response === 'maybe' ? guest.response : 'attending')
  const [companionCount, setCompanionCount] = useState(guest?.companionNames.length ?? 0)
  const [companionNames, setCompanionNames] = useState<string[]>(guest?.companionNames ?? [])
  const [note, setNote] = useState(guest?.message ?? '')
  const [congratulations, setCongratulations] = useState('')
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')
  const [error, setError] = useState('')
  const canEdit = data.accessMode !== 'preview'
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim()) { setStatus('error'); setError(t('invitationEngine.rsvp.nameRequired')); return }
    if (!canEdit) return
    setStatus('saving'); setError('')
    try { await submitInvitationRsvp({ invitationId: data.id, guestToken: token, guestName: name.trim(), response, companionCount, companionNames: companionNames.slice(0, companionCount).filter(Boolean), note, congratulations }); setStatus('success') } catch { setStatus('error'); setError(t('invitationInteractions:saveError')) }
  }
  const setCompanions = (count: number) => { setCompanionCount(count); setCompanionNames((current) => Array.from({ length: count }, (_, index) => current[index] ?? '')) }
  if (status === 'success') return <SectionFrame tokens={tokens} dark><div className="mx-auto max-w-xl py-6 text-center"><div className="mx-auto grid size-16 place-items-center rounded-full" style={{ backgroundColor: `${tokens.accentHex}25`, color: tokens.accentHex }}><Check size={25} /></div><h2 className={`mt-5 text-3xl text-ivory ${tokens.headingClass}`}>{t('invitationEngine.rsvp.successTitle')}</h2><p className="mt-3 text-sm leading-7 text-ivory/60">{t(useInvitationDataStore.getState().persistence === 'persistent' ? 'invitationInteractions:saved' : 'invitationInteractions:savedMemory')}</p><Button variant="gold" className="mt-5" onClick={() => setStatus('idle')}>{t('invitationInteractions:edit')}</Button></div></SectionFrame>
  return <SectionFrame tokens={tokens} dark><SectionHeading eyebrow={t('invitationEngine.rsvp.eyebrow')} title={t('invitationEngine.rsvp.title')} tokens={tokens} dark /><p className="mx-auto mt-5 max-w-xl text-center text-sm leading-7 text-ivory/60">{t('invitationEngine.rsvp.description')}</p>{preview && <p className="mx-auto mt-4 max-w-xl text-center text-xs text-brand-champagne">{t('invitationEngine.preview.interactionsDisabled')}</p>}<form className="mx-auto mt-8 max-w-xl space-y-4" onSubmit={submit} onFocusCapture={() => void trackInvitationEvent(data.id, 'rsvp_started', { once: true, preview, mode: data.accessMode })}><Input maxLength={120} label={t('invitationEngine.rsvp.name')} value={name} onChange={(event) => setName(event.target.value)} disabled={Boolean(guest?.name) && data.accessMode === 'personal' || !canEdit} /><div><p className="mb-2 text-sm font-semibold text-ivory">{t('invitationEngine.rsvp.response')}</p><div className="grid grid-cols-3 gap-2">{(['attending', 'declined', 'maybe'] as const).map((value) => <button className={`rounded-md border px-3 py-3 text-sm font-bold transition ${response === value ? 'text-brand-dark' : 'border-white/15 text-ivory/60 hover:border-white/35'}`} style={response === value ? { backgroundColor: tokens.accentHex, borderColor: tokens.accentHex } : undefined} type="button" onClick={() => setResponse(value)} key={value} disabled={!canEdit}>{t(`invitationEngine.rsvp.responses.${value}`)}</button>)}</div></div>{response === 'attending' && data.maxCompanions > 0 && <div><label className="mb-2 block text-sm font-semibold text-ivory" htmlFor="companion-count">{t('invitationEngine.rsvp.companions')}</label><select className="field" id="companion-count" value={companionCount} onChange={(event) => setCompanions(Number(event.target.value))} disabled={!canEdit}>{Array.from({ length: data.maxCompanions + 1 }, (_, count) => <option value={count} key={count}>{count}</option>)}</select>{companionNames.map((companion, index) => <Input className="mt-3" label={t('invitationEngine.rsvp.companionName', { index: index + 1 })} value={companion} onChange={(event) => setCompanionNames((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} disabled={!canEdit} key={index} />)}</div>}<Textarea maxLength={500} label={t('invitationEngine.rsvp.note')} value={note} onChange={(event) => setNote(event.target.value)} disabled={!canEdit} /><Textarea maxLength={600} label={t('invitationEngine.rsvp.congratulations')} value={congratulations} onChange={(event) => setCongratulations(event.target.value)} disabled={!canEdit} /><p className="text-xs text-ivory/40">{t('invitationEngine.rsvp.privacyNote')}</p>{error && <p className="rounded-md border border-red-300/30 bg-red-900/20 p-3 text-sm text-red-100" role="alert">{error}</p>}<Button className="w-full" variant="gold" type="submit" loading={status === 'saving'} disabled={!canEdit} leadingIcon={status === 'saving' ? <LoaderCircle size={16} /> : <Send size={16} />}>{status === 'saving' ? t('invitationEngine.rsvp.saving') : t('invitationEngine.rsvp.submit')}</Button></form></SectionFrame>
}

export function Guestbook({ data, tokens, guest, token, preview = false }: InvitationSectionProps) {
  const { t } = useTranslation()
  const [name, setName] = useState(guest?.name ?? '')
  const [message, setMessage] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')
  const [error, setError] = useState('')
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (preview) return
    setStatus('saving'); setError('')
    try { await submitInvitationGuestbook({ invitationId: data.id, guestToken: token, guestName: name.trim(), message, isPrivate }); setStatus('success'); setMessage('') } catch { setStatus('error'); setError(t('invitationInteractions:saveError')) }
  }
  return <SectionFrame tokens={tokens}><SectionHeading eyebrow={t('invitationEngine.guestbook.eyebrow')} title={t('invitationEngine.guestbook.title')} tokens={tokens} /><div className="mx-auto mt-8 grid max-w-2xl gap-4 sm:grid-cols-2">{data.guestbook.map((item) => <article className="rounded-card border border-brand-primary/10 bg-white/70 p-5" key={item.id}><p className="text-sm leading-7 text-brand-primary/75">“{item.message}”</p><p className="mt-4 text-xs font-bold text-brand-primary/45">{item.guestName}</p></article>)}</div><form className="mx-auto mt-9 max-w-xl space-y-4 rounded-card border border-brand-primary/10 bg-white/70 p-5 sm:p-6" onSubmit={submit}><p className="text-sm leading-6 text-brand-primary/60">{t('invitationEngine.guestbook.description')}</p><Input label={t('invitationEngine.guestbook.name')} value={name} onChange={(event) => setName(event.target.value)} disabled={Boolean(guest?.name) || preview} /><Textarea label={t('invitationEngine.guestbook.message')} value={message} onChange={(event) => setMessage(event.target.value)} maxLength={600} disabled={preview} hint={`${message.length}/600`} /><label className="flex items-center gap-2 text-sm text-brand-primary/65"><input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} disabled={preview} />{t('invitationEngine.guestbook.private')}</label>{error && <p className="text-sm text-red-700" role="alert">{error}</p>}{status === 'success' && <p className="text-sm text-emerald-700">{t('invitationInteractions:messageSaved')}</p>}<Button className="w-full" variant="primary" type="submit" loading={status === 'saving'} disabled={preview || !name.trim() || message.trim().length < 2} leadingIcon={<Send size={15} />}>{t('invitationEngine.guestbook.submit')}</Button></form></SectionFrame>
}

export function SharingActions({ data, tokens, token, preview }: InvitationSectionProps) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false), [error, setError] = useState(false)
  const url = typeof window === 'undefined' ? '/invite/' + data.slug : window.location.origin + '/invite/' + data.slug + (token ? '/g/' + token : '')
  const copiedFeedback = () => { setCopied(true); window.setTimeout(() => setCopied(false), 2000) }
  const copy = async () => { setError(false); try { await copyText(url); copiedFeedback(); void trackInvitationEvent(data.id, 'link_copied', { preview, mode: data.accessMode }) } catch { setError(true) } }
  const share = async () => { setError(false); void trackInvitationEvent(data.id, 'share_clicked', { preview, mode: data.accessMode }); if (!navigator.share) { await copy(); return } try { await navigator.share({ title: data.event.title.en, url }) } catch (reason) { if (!(reason instanceof DOMException && reason.name === 'AbortError')) setError(true) } }
  return <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-3 px-5 pb-14 sm:px-8"><Button variant="outline" onClick={() => void share()} leadingIcon={copied ? <Check size={15} /> : <Share2 size={15} />} style={{ borderColor: tokens.accentHex, color: tokens.accentHex }}>{copied ? t('invitationEngine.share.copied') : t('invitationEngine.share.button')}</Button><Button variant="ghost" onClick={() => void copy()} leadingIcon={<Copy size={15} />}>{t('invitationEngine.share.copy')}</Button>{error && <p className="w-full text-center text-sm" role="alert">{t('invitationInteractions:copyError')}</p>}</div>
}

export function InvitationFooter({ data, tokens, preview }: InvitationSectionProps) {
  const { t } = useTranslation()
  const footer = useRef<HTMLElement>(null)
  useEffect(() => { if (!footer.current || preview) return; const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) void trackInvitationEvent(data.id, 'invitation_completed', { once: true, mode: data.accessMode }) }, { threshold: .6 }); observer.observe(footer.current); return () => observer.disconnect() }, [data.id, data.accessMode, preview])
  return <footer ref={footer} className={`${tokens.shellClass} px-5 py-12 text-center`}><div className="mx-auto max-w-3xl border-t border-white/10 pt-8"><p className="text-xs font-bold uppercase tracking-[0.28em]" style={{ color: tokens.accentHex }}>{t('invitationEngine.footer.eyebrow')}</p><p className="mt-4 text-sm text-ivory/50">{data.theme.customTexts.footerNote || t('invitationEngine.footer.note')}</p><p className="mt-6 text-[0.65rem] font-bold tracking-[0.2em] text-ivory/35">RIWAYA · {data.templateVersion}</p></div></footer>
}

export function MemoryBanner({ data, tokens }: InvitationSectionProps) {
  const { i18n, t } = useTranslation()
  if (data.lifecycleStatus !== 'memory_mode') return null
  return <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8"><div className="rounded-card border p-5 text-center sm:p-7" style={{ borderColor: `${tokens.accentHex}70`, backgroundColor: `${tokens.accentHex}12` }}><Sparkles className="mx-auto" size={20} style={{ color: tokens.accentHex }} /><p className="mt-3 text-sm leading-7 text-brand-primary/70">{local(data.memoryMessage ?? { ar: t('invitationEngine.memory.default'), en: t('invitationEngine.memory.default') }, data.theme.language || i18n.language)}</p></div></div>
}

export function CheckInCard({ data, tokens }: InvitationSectionProps) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setStatus('saving'); setMessage('')
    try { const result = await checkInInvitationGuest({ invitationId: data.id, manualName: name }); setStatus('success'); setMessage(result.alreadyCheckedIn ? t('invitationEngine.checkIn.already') : t('invitationEngine.checkIn.success')) } catch (error) { setStatus('error'); setMessage(error instanceof Error ? error.message : t('invitationEngine.checkIn.error')) }
  }
  return <SectionFrame tokens={tokens} dark><SectionHeading eyebrow={t('invitationEngine.checkIn.eyebrow')} title={t('invitationEngine.checkIn.title')} tokens={tokens} dark /><div className="mx-auto mt-8 max-w-md text-center"><QrCode className="mx-auto" size={34} style={{ color: tokens.accentHex }} /><p className="mt-4 text-sm leading-7 text-ivory/60">{t('invitationEngine.checkIn.description')}</p><form className="mt-6 space-y-3" onSubmit={submit}><Input label={t('invitationEngine.checkIn.manualName')} value={name} onChange={(event) => setName(event.target.value)} /><Button className="w-full" variant="gold" type="submit" loading={status === 'saving'}>{t('invitationEngine.checkIn.submit')}</Button></form>{message && <p className={`mt-4 text-sm ${status === 'error' ? 'text-red-200' : 'text-brand-champagne'}`} role="status">{message}</p>}</div></SectionFrame>
}

