import { SITE_CURRENCY, formatMoney, getCurrencyName } from '@/config/currency'
import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useAdminStore } from '@/stores/admin.store'
import type { AdminPayment, AdminPaymentMethod, AdminPaymentStatus } from '@/types/admin'
import { AdminDemoBadge, AdminPageHeader, AdminSelectFilter, AdminStatusBadge, AdminTable, AdminTableCell, AdminToolbar } from '@/components/admin/admin-components'
import { Button, Input, Modal, Select, Textarea, Toast } from '@/components/ui'

const paymentStatuses: AdminPaymentStatus[] = ['unpaid', 'partial', 'paid', 'refunded', 'failed']
const paymentMethods: AdminPaymentMethod[] = ['manual', 'bank_transfer', 'cash', 'card_gateway']

export default function AdminPaymentsPage() {
  const { t, i18n } = useTranslation()
  const payments = useAdminStore((state) => state.payments)
  const orders = useAdminStore((state) => state.orders)
  const addPayment = useAdminStore((state) => state.addPayment)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState({ orderId: orders[0]?.id ?? '', amount: '', currency: SITE_CURRENCY, method: 'manual' as AdminPaymentMethod, status: 'paid' as AdminPaymentStatus, note: '' })
  const items = useMemo(() => payments.filter((payment) => (!status || payment.status === status) && `${payment.id} ${payment.orderId} ${payment.customerName}`.toLowerCase().includes(search.toLowerCase())), [payments, search, status])
  const save = () => { const order = orders.find((item) => item.id === form.orderId); if (!order || !form.amount) return; const payment: AdminPayment = { id: `payment-${Date.now()}`, orderId: order.id, customerId: order.customerId, customerName: order.customerName, amount: Number(form.amount), currency: form.currency, method: form.method, status: form.status, paidAt: form.status === 'paid' || form.status === 'partial' ? new Date().toISOString().slice(0, 10) : undefined, note: form.note, createdAt: new Date().toISOString().slice(0, 10) }; addPayment(payment); setModalOpen(false); setToast(t('admin.saved')) }
  return <div><AdminPageHeader titleKey="admin.payments" descriptionKey="admin.paymentsDescription" actions={<AdminDemoBadge />} /><AdminToolbar search={search} onSearch={setSearch} onAdd={() => setModalOpen(true)} addLabel={t('admin.addPayment')}><AdminSelectFilter label={t('admin.allStatuses')} value={status} onChange={setStatus} options={paymentStatuses.map((value) => ({ value, label: t(`admin.statuses.${value}`) }))} /></AdminToolbar><AdminTable headers={[t('admin.payment'), t('admin.order'), t('admin.customer'), t('admin.amount'), t('admin.method'), t('admin.status'), t('admin.date')]}>{items.map((payment) => <tr key={payment.id}><AdminTableCell><b>#{payment.id.replace('payment-', '')}</b><span className="mt-1 block text-xs text-brand-primary/45">{payment.note || t('admin.noNotes')}</span></AdminTableCell><AdminTableCell>{payment.orderId}</AdminTableCell><AdminTableCell>{payment.customerName}</AdminTableCell><AdminTableCell>{formatMoney(payment.amount, i18n.language)}</AdminTableCell><AdminTableCell>{t(`admin.paymentMethods.${payment.method}`)}</AdminTableCell><AdminTableCell><AdminStatusBadge status={payment.status} /></AdminTableCell><AdminTableCell muted>{payment.paidAt ?? payment.createdAt}</AdminTableCell></tr>)}</AdminTable>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t('admin.addPayment')}><div className="space-y-4"><Select label={t('admin.order')} value={form.orderId} onChange={(event) => setForm((current) => ({ ...current, orderId: event.target.value }))} options={orders.map((order) => ({ value: order.id, label: `${order.id} — ${order.customerName}` }))} /><Input label={t('admin.amount')} type="number" step="0.01" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} /><Input label={t('admin.currency')} value={getCurrencyName(i18n.language)} readOnly /><Select label={t('admin.method')} value={form.method} onChange={(event) => setForm((current) => ({ ...current, method: event.target.value as AdminPaymentMethod }))} options={paymentMethods.map((value) => ({ value, label: t(`admin.paymentMethods.${value}`) }))} /><Select label={t('admin.status')} value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as AdminPaymentStatus }))} options={paymentStatuses.map((value) => ({ value, label: t(`admin.statuses.${value}`) }))} /><Textarea label={t('admin.note')} value={form.note} onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))} /><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModalOpen(false)}>{t('common.close')}</Button><Button variant="gold" onClick={save} leadingIcon={<Plus size={15} />}>{t('admin.save')}</Button></div></div></Modal></div>
}
