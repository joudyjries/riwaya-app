import { useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useAdminStore } from '@/stores/admin.store'
import { exportRowsToCsv } from '@/services/admin.service'
import type { AdminGuestResponse } from '@/types/admin'
import { AdminDemoBadge, AdminPageHeader, AdminSelectFilter, AdminStatusBadge, AdminTable, AdminTableCell, AdminToolbar } from '@/components/admin/admin-components'
import { Toast } from '@/components/ui'

const responses: AdminGuestResponse[] = ['pending', 'attending', 'declined', 'maybe']

export default function AdminGuestsPage() {
  const { t } = useTranslation()
  const guests = useAdminStore((state) => state.guests)
  const invitations = useAdminStore((state) => state.invitations)
  const [search, setSearch] = useState('')
  const [response, setResponse] = useState('')
  const [invitationId, setInvitationId] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const items = useMemo(() => guests.filter((guest) => (!response || guest.response === response) && (!invitationId || guest.invitationId === invitationId) && `${guest.name} ${guest.email} ${guest.invitationSlug}`.toLowerCase().includes(search.toLowerCase())), [guests, invitationId, response, search])
  const exportGuests = () => { exportRowsToCsv(items.map((guest) => ({ name: guest.name, email: guest.email, invitation: guest.invitationSlug, response: guest.response, plusOne: guest.plusOne ? 'yes' : 'no', respondedAt: guest.respondedAt ?? '' })), 'riwaya-guests.csv'); setToast(t('admin.exportReady')) }
  const duplicateMessage = async (message: string) => { await navigator.clipboard?.writeText(message); setToast(t('admin.messageCopied')) }
  return <div><AdminPageHeader titleKey="admin.guests" descriptionKey="admin.guestsDescription" actions={<AdminDemoBadge />} /><div className="mb-5 rounded-card border border-brand-champagne/60 bg-brand-champagne/15 p-4 text-sm leading-6 text-brand-primary/70">{t('admin.guestPrivacyNote')}</div><AdminToolbar search={search} onSearch={setSearch} onExport={exportGuests}><AdminSelectFilter label={t('admin.allResponses')} value={response} onChange={setResponse} options={responses.map((value) => ({ value, label: t(`admin.statuses.${value}`) }))} /><AdminSelectFilter label={t('admin.allInvitations')} value={invitationId} onChange={setInvitationId} options={invitations.map((item) => ({ value: item.id, label: item.slug }))} /></AdminToolbar><AdminTable headers={[t('admin.guest'), t('admin.invitation'), t('admin.response'), t('admin.plusOne'), t('admin.message'), t('admin.respondedAt')]}>{items.map((guest) => <tr key={guest.id}><AdminTableCell><b>{guest.name}</b><span className="mt-1 block text-xs text-brand-primary/45">{guest.email || guest.phone}</span></AdminTableCell><AdminTableCell>{guest.invitationSlug}</AdminTableCell><AdminTableCell><AdminStatusBadge status={guest.response} /></AdminTableCell><AdminTableCell>{guest.plusOne ? t('common.yes') : t('common.no')}</AdminTableCell><AdminTableCell>{guest.message ? <button className="inline-flex items-center gap-1 text-start text-xs text-brand-primary underline decoration-brand-gold" type="button" onClick={() => duplicateMessage(guest.message)}>{guest.message}<Copy size={12} /></button> : <span className="text-xs text-brand-primary/40">—</span>}</AdminTableCell><AdminTableCell muted>{guest.respondedAt ?? '—'}</AdminTableCell></tr>)}</AdminTable>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<div className="sr-only"><Download aria-hidden="true" /></div></div>
}
