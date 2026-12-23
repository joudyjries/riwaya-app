import { sumMoney } from '@/config/currency'
import { formatDashboardMoney as formatMoney } from '@/features/customer/dashboard-format'
import { CalendarDays, ClipboardList, CreditCard, ExternalLink } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { getCustomerOrders } from '@/services/customer.service'
import { getLocalizedValue } from '@/lib/localized'
import { CustomerPageHeader, CustomerStatusBadge, CustomerTable, CustomerTableCell } from '@/components/customer/customer-components'
import { Card, CardContent, Skeleton } from '@/components/ui'
import { useCustomerWorkspace } from '@/features/customer/use-customer-workspace'

export default function CustomerOrdersPage() {
  const { t, i18n } = useTranslation()
  const { customerId } = useCustomerWorkspace()
  const { data: orders } = useQuery({ queryKey: ['customer-orders', customerId], queryFn: getCustomerOrders })
  if (!orders) return <div><CustomerPageHeader title={t('customer.myOrders')} description={t('customer.myOrdersDescription')} /><Skeleton className="h-72 rounded-card" /></div>
  return <div><CustomerPageHeader title={t('customer.myOrders')} description={t('customer.myOrdersDescription')} /><div className="grid gap-4 sm:grid-cols-3"><Card><CardContent><ClipboardList className="text-brand-gold" size={19} /><p className="mt-4 font-display text-3xl text-brand-dark">{orders.length}</p><p className="text-xs text-brand-primary/55">{t('customer.totalOrders')}</p></CardContent></Card><Card><CardContent><CreditCard className="text-brand-gold" size={19} /><p className="mt-4 font-display text-3xl text-brand-dark">{formatMoney(sumMoney(orders.map((order) => order.total)), i18n.language)}</p><p className="text-xs text-brand-primary/55">{t('customer.totalOrderValue')}</p></CardContent></Card><Card><CardContent><CalendarDays className="text-brand-gold" size={19} /><p className="mt-4 font-display text-3xl text-brand-dark">{orders.filter((order) => !['completed', 'cancelled'].includes(order.status)).length}</p><p className="text-xs text-brand-primary/55">{t('customer.ordersInProgress')}</p></CardContent></Card></div><div className="mt-5"><CustomerTable headers={[t('customer.orderNumber'), t('customer.template'), t('customer.orderDate'), t('customer.deliveryDate'), t('customer.price'), t('customer.remaining'), t('customer.status'), t('customer.actions')]}>{orders.map((order) => <tr key={order.id}><CustomerTableCell><b>#{order.id.replace('order-', '')}</b></CustomerTableCell><CustomerTableCell>{getLocalizedValue(order.templateName, i18n.language)}</CustomerTableCell><CustomerTableCell muted>{order.createdAt}</CustomerTableCell><CustomerTableCell muted>{order.deliveryDate}</CustomerTableCell><CustomerTableCell>{formatMoney(order.total, i18n.language)}</CustomerTableCell><CustomerTableCell>{formatMoney(order.dueAmount, i18n.language)}</CustomerTableCell><CustomerTableCell><CustomerStatusBadge status={order.status} /></CustomerTableCell><CustomerTableCell><Link className="icon-button size-8" to={`/dashboard/orders/${order.id}`} aria-label={t('customer.view')}><ExternalLink size={15} /></Link></CustomerTableCell></tr>)}</CustomerTable></div>{orders.length === 0 && <div className="mt-5 text-center text-sm text-brand-primary/55">{t('customer.noOrders')}</div>}</div>
}
