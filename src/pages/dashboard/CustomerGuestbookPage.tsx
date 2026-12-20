import { useMemo, useState } from 'react'
import { Archive, Eye, EyeOff, Heart, Download, Search, Star } from 'lucide-react'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'

import { getCustomerInvitation } from '@/services/customer.service'
import { exportRowsToCsv } from '@/services/admin.service'
import { useCustomerStore } from '@/stores/customer.store'
import { CustomerPageHeader } from '@/components/customer/customer-components'
import { Button, Card, CardContent, Input, Select, Toast } from '@/components/ui'

export default function CustomerGuestbookPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { data: invitation } = useQuery({ queryKey: ['customer-invitation', id], queryFn: () => getCustomerInvitation(id ?? ''), enabled: Boolean(id) })
  const messages = useCustomerStore((state) => state.guestbook.filter((item) => item.invitationId === id && !item.isArchived))
  const updateMessage = useCustomerStore((state) => state.updateGuestbookMessage)
  const [search, setSearch] = useState('')
  const [visibility, setVisibility] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const items = useMemo(() => messages.filter((message) => (!visibility || (visibility === 'visible' ? message.isVisible : !message.isVisible)) && `${message.guestName} ${message.message}`.toLowerCase().includes(search.toLowerCase())), [messages, search, visibility])
  const exportMessages = () => { exportRowsToCsv(items.map((message) => ({ guest: message.guestName, message: message.message, visible: message.isVisible ? 'yes' : 'no', favorite: message.isFavorite ? 'yes' : 'no', createdAt: message.createdAt })), 'riwaya-guestbook.csv'); setToast(t('customer.exportReady')) }
  if (!invitation) return <CustomerPageHeader title={t('customer.invitationNotFound')} description={t('customer.invitationNotFoundDescription')} />
  return <div><CustomerPageHeader title={t('customer.guestbook')} description={t('customer.guestbookDescription')} actions={<Button variant="outline" onClick={exportMessages} leadingIcon={<Download size={15} />}>{t('customer.export')}</Button>} /><div className="mb-5 flex flex-col gap-3 sm:flex-row"><div className="flex-1"><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('customer.searchMessages')} aria-label={t('customer.searchMessages')} /></div><Select value={visibility} onChange={(event) => setVisibility(event.target.value)} options={[{ value: '', label: t('customer.allMessages') }, { value: 'visible', label: t('customer.visibleMessages') }, { value: 'hidden', label: t('customer.hiddenMessages') }]} className="sm:w-48" /></div><div className="grid gap-4 md:grid-cols-2">{items.map((message) => <Card className="relative" key={message.id}><CardContent><div className="flex items-start justify-between gap-3"><div><p className="font-display text-2xl text-brand-dark">{message.guestName}</p><p className="mt-1 text-xs text-brand-primary/45">{message.createdAt.replace('T', ' ').replace('Z', '')}</p></div><Heart className={message.isFavorite ? 'fill-brand-gold text-brand-gold' : 'text-brand-primary/35'} size={18} /></div><p className="mt-5 text-sm leading-7 text-brand-primary/75">“{message.message}”</p><div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4"><Button variant="ghost" size="sm" onClick={() => updateMessage(message.id, { isFavorite: !message.isFavorite })} leadingIcon={<Star size={14} />}>{message.isFavorite ? t('customer.unfavorite') : t('customer.favorite')}</Button><Button variant="ghost" size="sm" onClick={() => updateMessage(message.id, { isVisible: !message.isVisible })} leadingIcon={message.isVisible ? <EyeOff size={14} /> : <Eye size={14} />}>{message.isVisible ? t('customer.hide') : t('customer.show')}</Button><Button variant="ghost" size="sm" onClick={() => { updateMessage(message.id, { isArchived: true }); setToast(t('customer.archived')) }} leadingIcon={<Archive size={14} />}>{t('customer.archive')}</Button></div></CardContent></Card>)}</div>{items.length === 0 && <div className="mt-5 rounded-card border border-dashed border-brand-champagne p-10 text-center"><Search className="mx-auto text-brand-gold" size={22} /><p className="mt-4 text-sm text-brand-primary/60">{t('customer.noMessages')}</p></div>}{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<div className="mt-6 rounded-card border border-dashed border-brand-champagne p-4 text-sm leading-6 text-brand-primary/60">{t('customer.guestbookMemoryNote')}</div></div>
}
