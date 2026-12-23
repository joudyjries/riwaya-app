import { formatMoney } from '@/config/currency'
import { useMemo, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useAdminStore } from '@/stores/admin.store'
import type { AdminCoupon, AdminCouponType } from '@/types/admin'
import { AdminDemoBadge, AdminPageHeader, AdminStatusBadge, AdminTable, AdminTableCell, AdminToolbar } from '@/components/admin/admin-components'
import { Button, Input, Modal, Select, Toast } from '@/components/ui'

const emptyCoupon: AdminCoupon = { id: '', code: '', type: 'percentage', value: 10, expiresAt: '2027-01-31', usageLimit: 50, usedCount: 0, packageIds: [], isActive: true }

export default function AdminCouponsPage() {
  const { t, i18n } = useTranslation()
  const coupons = useAdminStore((state) => state.coupons)
  const upsertCoupon = useAdminStore((state) => state.upsertCoupon)
  const removeCoupon = useAdminStore((state) => state.removeCoupon)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<AdminCoupon | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const items = useMemo(() => coupons.filter((coupon) => coupon.code.toLowerCase().includes(search.toLowerCase())), [coupons, search])
  const save = () => { if (!editing?.code) return; upsertCoupon({ ...editing, code: editing.code.toUpperCase() }); setEditing(null); setToast(t('admin.saved')) }
  return <div><AdminPageHeader titleKey="admin.coupons" descriptionKey="admin.couponsDescription" actions={<AdminDemoBadge />} /><AdminToolbar search={search} onSearch={setSearch} onAdd={() => setEditing({ ...emptyCoupon, id: `coupon-${Date.now()}` })} addLabel={t('admin.addCoupon')} /><AdminTable headers={[t('admin.code'), t('admin.discount'), t('admin.expires'), t('admin.usage'), t('admin.visibility'), t('admin.actions')]}>{items.map((coupon) => <tr key={coupon.id}><AdminTableCell><b>{coupon.code}</b><span className="mt-1 block text-xs text-brand-primary/45">{coupon.packageIds.length ? coupon.packageIds.join(', ') : t('admin.allPackages')}</span></AdminTableCell><AdminTableCell>{coupon.type === 'percentage' ? `${coupon.value}%` : formatMoney(coupon.value, i18n.language)}</AdminTableCell><AdminTableCell muted>{coupon.expiresAt}</AdminTableCell><AdminTableCell>{coupon.usedCount} / {coupon.usageLimit}</AdminTableCell><AdminTableCell><AdminStatusBadge status={coupon.isActive ? 'active' : 'archived'} /></AdminTableCell><AdminTableCell><div className="flex gap-1"><button className="icon-button size-8" type="button" onClick={() => setEditing(coupon)} aria-label={t('admin.edit')}><Pencil size={15} /></button><button className="icon-button size-8 text-red-700" type="button" onClick={() => { if (window.confirm(t('admin.confirmDelete'))) { removeCoupon(coupon.id); setToast(t('admin.deleted')) } }} aria-label={t('admin.delete')}><Trash2 size={15} /></button></div></AdminTableCell></tr>)}</AdminTable>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<Modal open={editing !== null} onClose={() => setEditing(null)} title={t('admin.editCoupon')}><div className="space-y-4">{editing && <><Input label={t('admin.code')} value={editing.code} onChange={(event) => setEditing({ ...editing, code: event.target.value })} /><Select label={t('admin.discountType')} value={editing.type} onChange={(event) => setEditing({ ...editing, type: event.target.value as AdminCouponType })} options={[{ value: 'percentage', label: t('admin.percentage') }, { value: 'fixed', label: t('admin.fixedAmount') }]} /><Input label={t('admin.discountValue')} type="number" step="0.01" value={editing.value} onChange={(event) => setEditing({ ...editing, value: Number(event.target.value) })} /><Input label={t('admin.expires')} type="date" value={editing.expiresAt} onChange={(event) => setEditing({ ...editing, expiresAt: event.target.value })} /><Input label={t('admin.usageLimit')} type="number" value={editing.usageLimit} onChange={(event) => setEditing({ ...editing, usageLimit: Number(event.target.value) })} /><label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={editing.isActive} onChange={(event) => setEditing({ ...editing, isActive: event.target.checked })} />{t('admin.active')}</label><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditing(null)}>{t('common.close')}</Button><Button variant="gold" onClick={save}>{t('admin.save')}</Button></div></>}</div></Modal></div>
}
