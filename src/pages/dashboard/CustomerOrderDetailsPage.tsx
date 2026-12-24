import { formatDashboardMoney as formatMoney } from '@/features/customer/dashboard-format'
import { useState } from 'react'
import { Check, CircleDot, MessageSquare, ShieldCheck } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { approveCustomerOrder, getCustomerOrder, requestOrderSupport } from '@/services/customer.service'
import { getLocalizedValue } from '@/lib/localized'
import { CustomerPageHeader, CustomerStatusBadge } from '@/components/customer/customer-components'
import { Button, Card, CardContent, Input, Textarea, Toast } from '@/components/ui'
import { CustomerSheet as Modal } from '@/components/customer/workspace-ui'
import { useCustomerWorkspace } from '@/features/customer/use-customer-workspace'

const timeline = ['pending_review', 'in_progress', 'awaiting_approval', 'completed'] as const

export default function CustomerOrderDetailsPage() {
  const { t, i18n } = useTranslation()
  const { customerId } = useCustomerWorkspace()
  const { id } = useParams()
  const queryClient = useQueryClient()
  const { data: order } = useQuery({ queryKey: ['customer-order', customerId, id], queryFn: () => getCustomerOrder(id ?? ''), enabled: Boolean(id) })
  const [supportOpen, setSupportOpen] = useState(false)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  if (!order) return <CustomerPageHeader title={t('customer.orderNotFound')} description={t('customer.orderNotFoundDescription')} />
  const currentIndex = order.status === 'completed' ? timeline.length - 1 : Math.max(0, timeline.indexOf(order.status as typeof timeline[number]))
  const approve = async () => { await approveCustomerOrder(order.id); void queryClient.invalidateQueries({ queryKey: ['customer-order', customerId, id] }); void queryClient.invalidateQueries({ queryKey: ['customer-orders'] }); setToast(t('customer.approved')) }
  const sendSupport = async () => { if (!subject.trim() || !message.trim()) return; await requestOrderSupport(order.id, subject, message); setSupportOpen(false); setSubject(''); setMessage(''); setToast(t('customer.requestSent')) }
  return <div><CustomerPageHeader title={`${t('customer.order')} #${order.id.replace('order-', '')}`} description={t('customer.orderDetailsDescription')} actions={<Link className="button button-ghost" to="/dashboard/orders">{t('customer.myOrders')}</Link>} /><div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]"><Card><CardContent><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-gold">{getLocalizedValue(order.templateName, i18n.language)}</p><h2 className="mt-3 font-display text-3xl text-brand-dark">{t('customer.orderTimeline')}</h2></div><CustomerStatusBadge status={order.status} /></div><div className="mt-8 space-y-0">{timeline.map((step, index) => { const history = order.statusHistory.find((entry) => entry.status === step); const done = index <= currentIndex; return <div className="relative flex gap-4 pb-7 last:pb-0" key={step}><div className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full border text-brand-primary" style={{ backgroundColor: done ? '#F4D9A4' : '#E6D8ED', borderColor: done ? '#B9985E' : 'rgba(36, 18, 48, 0.22)' }}>{done ? <Check size={15} /> : <CircleDot className="text-brand-primary/35" size={15} />}</div>{index < timeline.length - 1 && <span className={`absolute start-[0.95rem] top-8 h-full w-px ${done ? 'bg-brand-gold' : 'bg-line'}`} />}<div><p className="font-bold text-brand-dark">{t(`customer.timeline.${step}`)}</p><p className="mt-1 text-xs text-brand-primary/55">{history?.at ?? t('customer.waiting')}</p>{history?.note && <p className="mt-2 text-sm leading-6 text-brand-primary/65">{history.note}</p>}</div></div> })}</div></CardContent></Card><div className="space-y-5"><Card><CardContent><h2 className="font-display text-2xl text-brand-dark">{t('customer.orderSummary')}</h2><dl className="mt-5 space-y-3 text-sm"><div className="flex justify-between gap-3"><dt className="text-brand-primary/55">{t('customer.orderDate')}</dt><dd className="font-bold">{order.createdAt}</dd></div><div className="flex justify-between gap-3"><dt className="text-brand-primary/55">{t('customer.deliveryDate')}</dt><dd className="font-bold">{order.deliveryDate}</dd></div><div className="flex justify-between gap-3"><dt className="text-brand-primary/55">{t('customer.totalOrderValue')}</dt><dd className="font-bold">{formatMoney(order.total, i18n.language)}</dd></div><div className="flex justify-between gap-3"><dt className="text-brand-primary/55">{t('customer.remaining')}</dt><dd className="font-bold text-brand-primary">{formatMoney(order.dueAmount, i18n.language)}</dd></div></dl></CardContent></Card><Card><CardContent><h2 className="font-display text-2xl text-brand-dark">{t('customer.nextAction')}</h2><p className="mt-3 text-sm leading-6 text-brand-primary/60">{order.status === 'awaiting_approval' ? t('customer.approvalHint') : t('customer.supportHint')}</p><div className="mt-5 flex flex-wrap gap-2">{order.status === 'awaiting_approval' && <Button variant="gold" onClick={approve} leadingIcon={<ShieldCheck size={15} />}>{t('customer.approveInvitation')}</Button>}<Button variant="outline" onClick={() => setSupportOpen(true)} leadingIcon={<MessageSquare size={15} />}>{t('customer.requestSupport')}</Button></div></CardContent></Card></div></div>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<Modal open={supportOpen} onClose={() => setSupportOpen(false)} title={t('customer.requestSupport')}><div className="space-y-4"><Input label={t('customer.requestSubject')} value={subject} onChange={(event) => setSubject(event.target.value)} /><Textarea label={t('customer.requestMessage')} value={message} onChange={(event) => setMessage(event.target.value)} /><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setSupportOpen(false)}>{t('common.close')}</Button><Button variant="gold" onClick={sendSupport}>{t('customer.sendRequest')}</Button></div></div></Modal></div>
}
