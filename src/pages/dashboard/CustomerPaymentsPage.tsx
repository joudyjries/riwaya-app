import { SITE_CURRENCY, sumMoney } from '@/config/currency'
import { formatDashboardMoney as formatMoney } from '@/features/customer/dashboard-format'
import { useState } from 'react'
import { CheckCircle2, FileText, Upload, WalletCards } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { getCustomerOrders, getCustomerPayments, recordCustomerPayment } from '@/services/customer.service'
import { CustomerPageHeader, CustomerStatusBadge, CustomerTable, CustomerTableCell } from '@/components/customer/customer-components'
import { Button, Card, CardContent, Input, Select, Textarea, Toast } from '@/components/ui'
import { CustomerSheet as Modal } from '@/components/customer/workspace-ui'
import { useCustomerWorkspace } from '@/features/customer/use-customer-workspace'
import type { AdminPaymentStatus } from '@/types/admin'

export default function CustomerPaymentsPage() {
  const { t, i18n } = useTranslation()
  const { customerId } = useCustomerWorkspace()
  const queryClient = useQueryClient()
  const { data: payments = [] } = useQuery({ queryKey: ['customer-payments', customerId], queryFn: getCustomerPayments })
  const { data: orders = [] } = useQuery({ queryKey: ['customer-orders', customerId], queryFn: getCustomerOrders })
  const [modalOpen, setModalOpen] = useState(false)
  const [orderId, setOrderId] = useState(orders[0]?.id ?? '')
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState<AdminPaymentStatus>('partial')
  const [note, setNote] = useState('')
  const [receiptName, setReceiptName] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const total = sumMoney(orders.map((order) => order.total))
  const due = sumMoney(orders.map((order) => order.dueAmount))
  const paid = sumMoney(payments.map((payment) => payment.amount))
  const save = () => { const order = orders.find((item) => item.id === (orderId || orders[0]?.id)); if (!order || !Number.isFinite(Number(amount)) || Number(amount) <= 0) return; recordCustomerPayment({ id: `payment-${Date.now()}`, orderId: order.id, customerId: order.customerId, customerName: order.customerName, amount: Number(amount), currency: SITE_CURRENCY, method: 'manual', status, receiptUrl: receiptName ? `local://${receiptName}` : undefined, paidAt: status === 'paid' || status === 'partial' ? new Date().toISOString().slice(0, 10) : undefined, note: note || t('customer.receiptPending'), createdAt: new Date().toISOString().slice(0, 10) }); setModalOpen(false); setAmount(''); setNote(''); setReceiptName(''); void queryClient.invalidateQueries({ queryKey: ['customer-payments'] }); setToast(t('customer.paymentSubmitted')) }
  return <div><CustomerPageHeader title={t('customer.payments')} description={t('customer.paymentsDescription')} actions={<Button variant="gold" disabled={!orders.length} onClick={() => setModalOpen(true)} leadingIcon={<Upload size={15} />}>{t('customer.uploadReceipt')}</Button>} /><div className="grid gap-4 sm:grid-cols-3"><Card><CardContent><WalletCards className="text-brand-gold" size={19} /><p className="mt-4 font-display text-3xl text-brand-dark">{formatMoney(total, i18n.language)}</p><p className="text-xs text-brand-primary/55">{t('customer.totalOrderValue')}</p></CardContent></Card><Card><CardContent><CheckCircle2 className="text-emerald-700" size={19} /><p className="mt-4 font-display text-3xl text-brand-dark">{formatMoney(paid, i18n.language)}</p><p className="text-xs text-brand-primary/55">{t('dashboard.paidAmount')}</p></CardContent></Card><Card><CardContent><FileText className="text-brand-gold" size={19} /><p className="mt-4 font-display text-3xl text-brand-dark">{formatMoney(due, i18n.language)}</p><p className="text-xs text-brand-primary/55">{t('customer.remaining')}</p></CardContent></Card></div><div className="mt-5"><CustomerTable headers={[t('customer.payment'), t('customer.order'), t('customer.amount'), t('customer.method'), t('customer.status'), t('customer.date'), t('customer.receipt')]}>{payments.map((payment) => <tr key={payment.id}><CustomerTableCell><b>#{payment.id.replace('payment-', '')}</b><span className="mt-1 block text-xs text-brand-primary/45">{payment.note}</span></CustomerTableCell><CustomerTableCell>{payment.orderId}</CustomerTableCell><CustomerTableCell>{formatMoney(payment.amount, i18n.language)}</CustomerTableCell><CustomerTableCell>{t(`customer.paymentMethods.${payment.method}`)}</CustomerTableCell><CustomerTableCell><CustomerStatusBadge status={payment.status} /></CustomerTableCell><CustomerTableCell muted>{payment.paidAt ?? payment.createdAt}</CustomerTableCell><CustomerTableCell>{payment.receiptUrl ? <span className="text-xs text-emerald-700">{t('customer.available')}</span> : <span className="text-xs text-brand-primary/45">{t('customer.notAvailable')}</span>}</CustomerTableCell></tr>)}</CustomerTable></div><div className="mt-5 rounded-card border border-dashed border-brand-champagne p-4 text-sm leading-6 text-brand-primary/60">{t('customer.paymentFutureNote')}</div>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t('customer.uploadReceipt')}><div className="space-y-4"><Select label={t('customer.order')} value={orderId || orders[0]?.id || ''} onChange={(event) => setOrderId(event.target.value)} options={orders.map((order) => ({ value: order.id, label: `${order.id} — ${formatMoney(order.total, i18n.language)}` }))} /><Input label={t('customer.amount')} type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /><Select label={t('customer.status')} value={status} onChange={(event) => setStatus(event.target.value as AdminPaymentStatus)} options={[{ value: 'partial', label: t('customer.statuses.partial') }, { value: 'paid', label: t('customer.statuses.paid') }]} /><Input label={t('customer.receiptFile')} type="file" accept="image/*,.pdf" onChange={(event) => setReceiptName(event.target.files?.[0]?.name ?? '')} /><Textarea label={t('customer.note')} value={note} onChange={(event) => setNote(event.target.value)} /><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModalOpen(false)}>{t('common.close')}</Button><Button variant="gold" onClick={save}>{t('customer.submitReceipt')}</Button></div></div></Modal></div>
}
