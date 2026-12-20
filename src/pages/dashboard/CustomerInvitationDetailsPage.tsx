import { useState } from 'react'
import { CheckCircle2, ClipboardPenLine, Copy, ExternalLink, Image, Settings2, Share2, UsersRound } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { getCustomerGuests, getCustomerInvitation, getCustomerShareStats, requestInvitationEdit } from '@/services/customer.service'
import { getLocalizedValue } from '@/lib/localized'
import { useCustomerStore } from '@/stores/customer.store'
import { CustomerPageHeader, CustomerStatusBadge } from '@/components/customer/customer-components'
import { Button, Card, CardContent, Input, Modal, Tabs, Textarea, Toast } from '@/components/ui'

export default function CustomerInvitationDetailsPage() {
  const { t, i18n } = useTranslation()
  const { id } = useParams()
  const { data: invitation } = useQuery({ queryKey: ['customer-invitation', id], queryFn: () => getCustomerInvitation(id ?? ''), enabled: Boolean(id) })
  const { data: guests = [] } = useQuery({ queryKey: ['customer-guests', id], queryFn: () => getCustomerGuests(id ?? ''), enabled: Boolean(id) })
  const guestbook = useCustomerStore((state) => state.guestbook.filter((item) => item.invitationId === id && !item.isArchived))
  const [requestOpen, setRequestOpen] = useState(false)
  const [requestSubject, setRequestSubject] = useState('')
  const [requestMessage, setRequestMessage] = useState('')
  const [toast, setToast] = useState<string | null>(null)

  if (!invitation) return <div><CustomerPageHeader title={t('customer.invitationNotFound')} description={t('customer.invitationNotFoundDescription')} /><Link className="button button-primary" to="/dashboard/invitations">{t('customer.backToInvitations')}</Link></div>

  const copy = async () => { await navigator.clipboard?.writeText(`${window.location.origin}/invite/${invitation.slug}`); setToast(t('customer.linkCopied')) }
  const share = async () => { const url = `${window.location.origin}/invite/${invitation.slug}`; if (navigator.share) await navigator.share({ title: invitation.eventTitle ?? getLocalizedValue(invitation.templateName, i18n.language), url }); else await copy() }
  const submitRequest = async () => { if (!requestSubject.trim() || !requestMessage.trim()) return; await requestInvitationEdit(invitation.id, requestSubject, requestMessage); setRequestOpen(false); setRequestSubject(''); setRequestMessage(''); setToast(t('customer.requestSent')) }
  const shareStats = getCustomerShareStats(invitation.id)
  const commonActions = <div className="flex flex-wrap gap-2"><Link className="button button-primary button-sm" to={`/invite/${invitation.slug}`} target="_blank"><ExternalLink size={14} />{t('customer.preview')}</Link><Button variant="outline" size="sm" onClick={copy} leadingIcon={<Copy size={14} />}>{t('customer.copyLink')}</Button><Button variant="outline" size="sm" onClick={share} leadingIcon={<Share2 size={14} />}>{t('customer.share')}</Button></div>
  const tabs = [
    {
      id: 'overview', label: t('customer.tabs.overview'), content: <div className="space-y-5"><Card className="overflow-hidden bg-brand-dark text-ivory"><CardContent className="relative p-6 sm:p-8"><div className="absolute -end-10 -top-10 size-48 rounded-full bg-brand-gold/15 blur-3xl" /><div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between"><div><CustomerStatusBadge status={invitation.publicationStatus} /><h2 className="mt-4 font-display text-4xl text-ivory">{invitation.eventTitle ?? getLocalizedValue(invitation.templateName, i18n.language)}</h2><p className="mt-2 text-sm text-ivory/60">{invitation.eventDate} · {invitation.eventVenue}</p></div>{commonActions}</div></CardContent></Card><div className="grid gap-4 sm:grid-cols-3"><Card><CardContent><UsersRound className="text-brand-gold" size={19} /><p className="mt-4 font-display text-3xl text-brand-dark">{guests.length}</p><p className="text-xs text-brand-primary/55">{t('customer.totalGuests')}</p></CardContent></Card><Card><CardContent><CheckCircle2 className="text-emerald-700" size={19} /><p className="mt-4 font-display text-3xl text-brand-dark">{invitation.rsvpCount}</p><p className="text-xs text-brand-primary/55">{t('customer.confirmedAttendance')}</p></CardContent></Card><Card><CardContent><Share2 className="text-brand-gold" size={19} /><p className="mt-4 font-display text-3xl text-brand-dark">{shareStats.views}</p><p className="text-xs text-brand-primary/55">{t('customer.views')}</p></CardContent></Card></div><div className="grid gap-4 md:grid-cols-2"><Link className="rounded-card border border-line p-5 transition hover:border-brand-champagne" to={`/dashboard/invitations/${invitation.id}/guests`}><UsersRound className="text-brand-gold" size={19} /><h3 className="mt-4 font-display text-2xl text-brand-dark">{t('customer.manageGuests')}</h3><p className="mt-2 text-sm text-brand-primary/60">{t('customer.manageGuestsDescription')}</p></Link><Link className="rounded-card border border-line p-5 transition hover:border-brand-champagne" to={`/dashboard/invitations/${invitation.id}/rsvp`}><CheckCircle2 className="text-brand-gold" size={19} /><h3 className="mt-4 font-display text-2xl text-brand-dark">{t('customer.rsvpAnalytics')}</h3><p className="mt-2 text-sm text-brand-primary/60">{t('customer.rsvpAnalyticsDescription')}</p></Link></div></div>,
    },
    {
      id: 'details', label: t('customer.tabs.details'), content: <Card><CardContent><div className="grid gap-5 sm:grid-cols-2"><div><p className="text-xs text-brand-primary/50">{t('customer.eventTitle')}</p><p className="mt-1 font-bold">{invitation.eventTitle ?? '—'}</p></div><div><p className="text-xs text-brand-primary/50">{t('customer.eventDate')}</p><p className="mt-1 font-bold">{invitation.eventDate ?? '—'}</p></div><div><p className="text-xs text-brand-primary/50">{t('customer.venue')}</p><p className="mt-1 font-bold">{invitation.eventVenue ?? '—'}</p></div><div><p className="text-xs text-brand-primary/50">{t('customer.linkExpiry')}</p><p className="mt-1 font-bold">{invitation.expiresAt ?? t('customer.noExpiry')}</p></div></div><div className="mt-6 border-t border-line pt-5"><Button variant="gold" onClick={() => setRequestOpen(true)} leadingIcon={<ClipboardPenLine size={15} />}>{t('customer.requestEdit')}</Button><p className="mt-3 text-xs leading-5 text-brand-primary/50">{t('customer.requestEditHint')}</p></div></CardContent></Card>,
    },
    {
      id: 'design', label: t('customer.tabs.design'), content: <Card><CardContent><div className="grid gap-6 md:grid-cols-[13rem_1fr] md:items-center"><img className="mx-auto aspect-[3/4] w-48 rounded-panel object-cover shadow-card md:mx-0" src={`/templates/${invitation.templateId === 'template-01' ? 'noor-01.svg' : 'safha-01.svg'}`} alt="" /><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-gold">{t('customer.selectedTemplate')}</p><h2 className="mt-3 font-display text-3xl text-brand-dark">{getLocalizedValue(invitation.templateName, i18n.language)}</h2><p className="mt-3 text-sm leading-7 text-brand-primary/60">{t('customer.designManagedNote')}</p><div className="mt-5 flex flex-wrap gap-2"><Link className="button button-outline" to={`/templates/${invitation.templateId}`}><Image size={15} />{t('customer.viewTemplate')}</Link><Button variant="gold" onClick={() => setRequestOpen(true)} leadingIcon={<Settings2 size={15} />}>{t('customer.requestDesignChange')}</Button></div></div></div></CardContent></Card>,
    },
    {
      id: 'guests', label: t('customer.tabs.guests'), content: <Card><CardContent><div className="flex items-center justify-between gap-3"><div><h2 className="font-display text-2xl text-brand-dark">{t('customer.guestList')}</h2><p className="mt-2 text-sm text-brand-primary/60">{guests.length} {t('customer.guestsRegistered')}</p></div><Link className="button button-primary button-sm" to={`/dashboard/invitations/${invitation.id}/guests`}>{t('customer.openGuestManager')}</Link></div></CardContent></Card>,
    },
    {
      id: 'rsvp', label: t('customer.tabs.rsvp'), content: <Card><CardContent><div className="flex items-center justify-between gap-3"><div><h2 className="font-display text-2xl text-brand-dark">{t('customer.rsvpAnalytics')}</h2><p className="mt-2 text-sm text-brand-primary/60">{invitation.rsvpCount} {t('customer.confirmedAttendance')}</p></div><Link className="button button-primary button-sm" to={`/dashboard/invitations/${invitation.id}/rsvp`}>{t('customer.openRsvp')}</Link></div></CardContent></Card>,
    },
    {
      id: 'guestbook', label: t('customer.tabs.guestbook'), content: <Card><CardContent><div className="flex items-center justify-between gap-3"><div><h2 className="font-display text-2xl text-brand-dark">{t('customer.guestbook')}</h2><p className="mt-2 text-sm text-brand-primary/60">{guestbook.length} {t('customer.messages')}</p></div><Link className="button button-primary button-sm" to={`/dashboard/invitations/${invitation.id}/guestbook`}>{t('customer.openGuestbook')}</Link></div></CardContent></Card>,
    },
    {
      id: 'share', label: t('customer.tabs.share'), content: <Card><CardContent><h2 className="font-display text-2xl text-brand-dark">{t('customer.shareInvitation')}</h2><p className="mt-2 text-sm leading-6 text-brand-primary/60">{t('customer.shareDescription')}</p><div className="mt-5 rounded-card bg-ivory p-4 text-sm text-brand-primary/70">{window.location.origin}/invite/{invitation.slug}</div><div className="mt-4">{commonActions}</div></CardContent></Card>,
    },
  ]
  return <div><CustomerPageHeader title={invitation.eventTitle ?? getLocalizedValue(invitation.templateName, i18n.language)} description={t('customer.invitationDetailsDescription')} actions={<Link className="button button-ghost" to="/dashboard/invitations">{t('customer.backToInvitations')}</Link>} /><Tabs items={tabs} />{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<Modal open={requestOpen} onClose={() => setRequestOpen(false)} title={t('customer.requestEdit')}><div className="space-y-4"><Input label={t('customer.requestSubject')} value={requestSubject} onChange={(event) => setRequestSubject(event.target.value)} /><Textarea label={t('customer.requestMessage')} value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} /><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setRequestOpen(false)}>{t('common.close')}</Button><Button variant="gold" onClick={submitRequest}>{t('customer.sendRequest')}</Button></div></div></Modal></div>
}
