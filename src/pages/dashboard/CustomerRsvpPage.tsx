import { useMemo, useState } from 'react'
import { CheckCircle2, Download, QrCode, UsersRound, XCircle } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { getCustomerGuests, getCustomerInvitation, updateCustomerGuest } from '@/services/customer.service'
import { exportRowsToCsv } from '@/services/admin.service'
import type { AdminGuestResponse, GuestRecord } from '@/types/admin'
import { CustomerPageHeader, CustomerStatCard, CustomerStatusBadge, CustomerTable, CustomerTableCell } from '@/components/customer/customer-components'
import { Button, Card, CardContent, Modal, Select, Toast } from '@/components/ui'

const responses: AdminGuestResponse[] = ['pending', 'attending', 'declined', 'maybe']

export default function CustomerRsvpPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const queryClient = useQueryClient()
  const { data: invitation } = useQuery({ queryKey: ['customer-invitation', id], queryFn: () => getCustomerInvitation(id ?? ''), enabled: Boolean(id) })
  const { data: guests = [] } = useQuery({ queryKey: ['customer-guests', id], queryFn: () => getCustomerGuests(id ?? ''), enabled: Boolean(id) })
  const [filter, setFilter] = useState('')
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const items = useMemo(() => guests.filter((guest) => !filter || guest.response === filter), [filter, guests])
  const stats = { total: guests.length, attending: guests.filter((guest) => guest.response === 'attending').length, declined: guests.filter((guest) => guest.response === 'declined').length, pending: guests.filter((guest) => guest.response === 'pending').length, expected: guests.reduce((sum, guest) => sum + (guest.response === 'attending' ? 1 + Number(guest.plusOne) : 0), 0) }
  const exportRsvp = () => { exportRowsToCsv(items.map((guest) => ({ guest: guest.name, email: guest.email, response: guest.response, plusOne: guest.plusOne ? 'yes' : 'no', message: guest.message, respondedAt: guest.respondedAt ?? '' })), 'riwaya-rsvp.csv'); setToast(t('customer.exportReady')) }
  const checkIn = (guest: GuestRecord) => { updateCustomerGuest(guest.id, { checkedIn: true }); void queryClient.invalidateQueries({ queryKey: ['customer-guests', id] }); setToast(t('customer.checkedIn')) }
  if (!invitation) return <CustomerPageHeader title={t('customer.invitationNotFound')} description={t('customer.invitationNotFoundDescription')} />
  const qrAvailable = invitation.features.includes('qr_checkin')
  return <div><CustomerPageHeader title={t('customer.rsvpTitle')} description={t('customer.rsvpDescription')} actions={<Button variant="outline" onClick={exportRsvp} leadingIcon={<Download size={15} />}>{t('customer.export')}</Button>} /><section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"><CustomerStatCard label={t('customer.totalGuests')} value={stats.total} icon={<UsersRound size={19} />} /><CustomerStatCard label={t('customer.confirmedAttendance')} value={stats.attending} icon={<CheckCircle2 size={19} />} tone="success" /><CustomerStatCard label={t('customer.declinedAttendance')} value={stats.declined} icon={<XCircle size={19} />} /><CustomerStatCard label={t('customer.waitingForReply')} value={stats.pending} icon={<UsersRound size={19} />} tone="gold" /><CustomerStatCard label={t('customer.expectedPeople')} value={stats.expected} icon={<UsersRound size={19} />} /></section><Card className="mt-5"><CardContent><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display text-2xl text-brand-dark">{t('customer.attendanceDay')}</h2><p className="mt-2 text-sm text-brand-primary/60">{qrAvailable ? t('customer.qrCheckinReady') : t('customer.qrCheckinFuture')}</p></div><Button variant={qrAvailable ? 'gold' : 'outline'} disabled={!qrAvailable} onClick={() => setCheckInOpen(true)} leadingIcon={<QrCode size={15} />}>{t('customer.openCheckin')}</Button></div></CardContent></Card><div className="mt-5 flex justify-end"><Select aria-label={t('customer.response')} value={filter} onChange={(event) => setFilter(event.target.value)} options={[{ value: '', label: t('customer.allResponses') }, ...responses.map((value) => ({ value, label: t(`customer.statuses.${value}`) }))]} className="h-10 min-w-44" /></div><div className="mt-3"><CustomerTable headers={[t('customer.guest'), t('customer.response'), t('customer.plusOne'), t('customer.message'), t('customer.respondedAt'), t('customer.checkin')]}>{items.map((guest) => <tr key={guest.id}><CustomerTableCell><b>{guest.name}</b><span className="mt-1 block text-xs text-brand-primary/45">{guest.email}</span></CustomerTableCell><CustomerTableCell><CustomerStatusBadge status={guest.response} /></CustomerTableCell><CustomerTableCell>{guest.plusOne ? t('common.yes') : t('common.no')}</CustomerTableCell><CustomerTableCell className="max-w-xs truncate">{guest.message || '—'}</CustomerTableCell><CustomerTableCell muted>{guest.respondedAt ?? '—'}</CustomerTableCell><CustomerTableCell>{guest.checkedIn ? <CustomerStatusBadge status="completed" /> : <Button size="sm" variant="ghost" onClick={() => checkIn(guest)} disabled={!qrAvailable}>{t('customer.checkin')}</Button>}</CustomerTableCell></tr>)}</CustomerTable></div>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<Modal open={checkInOpen} onClose={() => setCheckInOpen(false)} title={t('customer.openCheckin')}><div className="space-y-4"><div className="mx-auto grid size-40 place-items-center rounded-card bg-brand-dark text-brand-champagne"><QrCode size={80} /></div><p className="text-center text-sm leading-6 text-brand-primary/65">{t('customer.checkinMockNote')}</p><Button className="w-full" variant="gold" onClick={() => setCheckInOpen(false)}>{t('common.close')}</Button></div></Modal></div>
}
