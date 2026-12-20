import { useMemo, useState } from 'react'
import { Copy, Eye, Link2, QrCode } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { useAdminStore } from '@/stores/admin.store'
import type { AdminInvitationRecord, AdminPublicationStatus } from '@/types/admin'
import { AdminDemoBadge, AdminPageHeader, AdminSelectFilter, AdminStatusBadge, AdminTable, AdminTableCell, AdminToolbar } from '@/components/admin/admin-components'
import { getLocalizedValue } from '@/lib/localized'
import { Button, Modal, Select, Toast } from '@/components/ui'

const publicationStatuses: AdminPublicationStatus[] = ['draft', 'scheduled', 'published', 'paused', 'archived', 'expired']

function QrPreview({ value }: { value: string }) {
  const cells = Array.from({ length: 81 }, (_, index) => ((index * 17 + value.length * 7) % 5) < 2)
  return <div className="grid size-32 grid-cols-9 gap-0.5 rounded-md bg-white p-2 shadow-inner" aria-label="QR preview">{cells.map((filled, index) => <span className={filled ? 'bg-brand-dark' : 'bg-white'} key={index} />)}</div>
}

export default function AdminInvitationsPage() {
  const { t, i18n } = useTranslation()
  const localized = (value: { ar: string; en: string }) => getLocalizedValue(value, i18n.language)
  const invitations = useAdminStore((state) => state.invitations)
  const updateInvitation = useAdminStore((state) => state.updateInvitation)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState<AdminInvitationRecord | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const items = useMemo(() => invitations.filter((item) => (!status || item.publicationStatus === status) && `${item.slug} ${item.customerName} ${item.templateName.ar} ${item.templateName.en}`.toLowerCase().includes(search.toLowerCase())), [invitations, search, status])
  const copyLink = async (slug: string) => { const link = `${window.location.origin}/invite/${slug}`; await navigator.clipboard?.writeText(link); setToast(t('admin.linkCopied')) }
  return <div><AdminPageHeader titleKey="admin.invitations" descriptionKey="admin.invitationsDescription" actions={<AdminDemoBadge />} /><AdminToolbar search={search} onSearch={setSearch}><AdminSelectFilter label={t('admin.allPublicationStatuses')} value={status} onChange={setStatus} options={publicationStatuses.map((value) => ({ value, label: t(`admin.statuses.${value}`) }))} /></AdminToolbar><AdminTable headers={[t('admin.slug'), t('admin.customer'), t('admin.template'), t('admin.orderStatus'), t('admin.publicationStatus'), t('admin.rsvp'), t('admin.actions')]}>{items.map((item) => <tr key={item.id}><AdminTableCell><b>{item.slug}</b><span className="mt-1 block text-xs text-brand-primary/45">{item.viewCount} {t('admin.views')}</span></AdminTableCell><AdminTableCell>{item.customerName}</AdminTableCell><AdminTableCell>{localized(item.templateName)}</AdminTableCell><AdminTableCell><AdminStatusBadge status={item.orderStatus} /></AdminTableCell><AdminTableCell><AdminStatusBadge status={item.publicationStatus} /></AdminTableCell><AdminTableCell>{item.rsvpCount}</AdminTableCell><AdminTableCell><div className="flex gap-1"><Link className="icon-button size-8" to={`/invite/${item.slug}`} aria-label={t('admin.view')}><Eye size={15} /></Link><button className="icon-button size-8" type="button" onClick={() => copyLink(item.slug)} aria-label={t('admin.copyLink')}><Copy size={15} /></button><button className="icon-button size-8" type="button" onClick={() => setSelected(item)} aria-label={t('admin.qrCode')}><QrCode size={15} /></button></div></AdminTableCell></tr>)}</AdminTable>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<Modal open={selected !== null} onClose={() => setSelected(null)} title={t('admin.invitationDetails')} className="max-w-xl"><div className="space-y-5">{selected && <><div className="flex flex-col items-center gap-4 rounded-card bg-ivory p-5"><QrPreview value={selected.slug} /><p className="flex items-center gap-2 text-sm font-bold"><Link2 size={15} />{window.location.origin}/invite/{selected.slug}</p></div><div className="grid gap-3 sm:grid-cols-2"><Select label={t('admin.publicationStatus')} value={selected.publicationStatus} onChange={(event) => { const next = event.target.value as AdminPublicationStatus; updateInvitation(selected.id, { publicationStatus: next }); setSelected({ ...selected, publicationStatus: next }); setToast(t('admin.saved')) }} options={publicationStatuses.map((value) => ({ value, label: t(`admin.statuses.${value}`) }))} /><div className="rounded-md border border-line p-3"><p className="text-xs text-brand-primary/50">{t('admin.features')}</p><p className="mt-2 text-sm text-brand-dark">{selected.features.length} {t('admin.enabledFeatures')}</p></div></div><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => copyLink(selected.slug)} leadingIcon={<Copy size={15} />}>{t('admin.copyLink')}</Button><Button variant="ghost" onClick={() => setSelected(null)}>{t('common.close')}</Button></div></>}</div></Modal></div>
}
