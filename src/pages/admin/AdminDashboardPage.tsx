import { formatMoney as formatSiteMoney } from '@/config/currency'
import { useState } from 'react'
import { Activity, CalendarDays, Banknote, ClipboardList, CreditCard, Users, UserRoundCheck, WalletCards } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { AdminDemoBadge, AdminPageHeader, AdminSectionTitle, AdminStatCard, AdminStatusBadge, AdminTable, AdminTableCell } from '@/components/admin/admin-components'
import { getLocalizedValue } from '@/lib/localized'
import { Button, Card, CardContent, Select } from '@/components/ui'
import { getAdminDashboard } from '@/services/admin.service'

const chartColors = ['#241230', '#B9985E', '#51365F', '#73985F', '#B95670']

export default function AdminDashboardPage() {
  const { t, i18n } = useTranslation()
  const [range, setRange] = useState('30d')
  const { data } = useQuery({ queryKey: ['admin-dashboard', range], queryFn: () => getAdminDashboard(range as '7d' | '30d' | '90d') })
  const localized = (value: { ar: string; en: string }) => getLocalizedValue(value, i18n.language)
  const dashboard = data
  const formatMoney = (value: number) => formatSiteMoney(value, i18n.language)

  if (!dashboard) return <div className="space-y-6"><AdminPageHeader titleKey="admin.dashboard" descriptionKey="admin.dashboardDescription" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <div className="skeleton h-32 rounded-card" key={index} />)}</div></div>

  return (
    <div>
      <AdminPageHeader titleKey="admin.dashboard" descriptionKey="admin.dashboardDescription" actions={<div className="flex items-center gap-2"><AdminDemoBadge /><Select aria-label={t('admin.dateRange')} value={range} onChange={(event) => setRange(event.target.value)} options={[{ value: '7d', label: t('admin.last7Days') }, { value: '30d', label: t('admin.last30Days') }, { value: '90d', label: t('admin.last90Days') }]} className="h-10 min-w-36" /></div>} />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label={t('admin.metrics')}>
        <AdminStatCard label={t('admin.metrics.customers')} value={dashboard.stats.customers} detail={t('admin.metrics.totalCustomers')} icon={<Users size={19} />} />
        <AdminStatCard label={t('admin.metrics.newOrders')} value={dashboard.stats.newOrders} detail={t('admin.metrics.thisPeriod')} icon={<ClipboardList size={19} />} tone="gold" />
        <AdminStatCard label={t('admin.metrics.activeOrders')} value={dashboard.stats.activeOrders} detail={t('admin.metrics.needsFollowUp')} icon={<Activity size={19} />} />
        <AdminStatCard label={t('admin.metrics.activeInvitations')} value={dashboard.stats.activeInvitations} detail={t('admin.metrics.publishedOrScheduled')} icon={<CalendarDays size={19} />} tone="success" />
        <AdminStatCard label={t('admin.metrics.pendingApproval')} value={dashboard.stats.pendingApproval} detail={t('admin.metrics.reviewQueue')} icon={<UserRoundCheck size={19} />} tone="gold" />
        <AdminStatCard label={t('admin.metrics.revenue')} value={formatMoney(dashboard.stats.revenue)} detail={t('admin.metrics.mockRevenue')} icon={<Banknote size={19} />} tone="success" />
        <AdminStatCard label={t('admin.metrics.due')} value={formatMoney(dashboard.stats.due)} detail={t('admin.metrics.outstanding')} icon={<WalletCards size={19} />} tone="gold" />
        <AdminStatCard label={t('admin.metrics.rsvp')} value={dashboard.stats.rsvpConfirmed} detail={t('admin.metrics.confirmedResponses')} icon={<CreditCard size={19} />} />
      </section>
      <section className="mt-8 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <Card><CardContent><AdminSectionTitle title={t('admin.revenueTrend')} /><div className="h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={dashboard.revenueSeries} margin={{ top: 10, right: 6, left: -16, bottom: 0 }}><defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#735481" stopOpacity={0.5} /><stop offset="100%" stopColor="#91749F" stopOpacity={0.08} /></linearGradient></defs><CartesianGrid stroke="rgba(36, 18, 48, 0.12)" strokeDasharray="4 4" vertical={false} /><XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: '#594362' }} /><YAxis tickLine={false} axisLine={false} fontSize={11} tick={{ fill: '#594362' }} /><Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(36, 18, 48, 0.14)', background: '#E6D8ED', color: '#241230' }} /><Area type="monotone" dataKey="revenue" stroke="#B9985E" strokeWidth={2.4} fill="url(#revenueFill)" name={t('admin.revenue')} /></AreaChart></ResponsiveContainer></div></CardContent></Card>
        <Card><CardContent><AdminSectionTitle title={t('admin.occasionDistribution')} /><div className="h-72"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={dashboard.occasionDistribution.map((item) => ({ ...item, label: t(`occasions.${item.categoryId}`) }))} dataKey="value" nameKey="label" innerRadius={56} outerRadius={88} paddingAngle={3}>{dashboard.occasionDistribution.map((item, index) => <Cell key={item.categoryId} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /></PieChart></ResponsiveContainer></div></CardContent></Card>
      </section>
      <section className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card><CardContent><AdminSectionTitle title={t('admin.popularTemplates')} /><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={dashboard.popularTemplates.map((item) => ({ ...item, label: localized(item.name).slice(0, 16) }))} layout="vertical" margin={{ left: 8, right: 12 }}><CartesianGrid stroke="rgba(36, 18, 48, 0.12)" strokeDasharray="4 4" horizontal={false} /><XAxis type="number" hide /><YAxis dataKey="label" type="category" width={110} tickLine={false} axisLine={false} fontSize={11} tick={{ fill: '#594362' }} /><Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(36, 18, 48, 0.14)', background: '#E6D8ED', color: '#241230' }} /><Bar dataKey="orders" fill="#241230" radius={[0, 5, 5, 0]} name={t('admin.orders')} /></BarChart></ResponsiveContainer></div></CardContent></Card>
        <Card><CardContent><AdminSectionTitle title={t('admin.upcomingEvents')} /><div className="space-y-3">{dashboard.upcomingEvents.map((event) => <div className="flex items-center justify-between gap-3 rounded-card border border-line bg-ivory/50 p-4" key={event.id}><div><p className="font-bold text-brand-dark">{event.title}</p><p className="mt-1 text-xs text-brand-primary/55">{event.date}</p></div><Button variant="ghost" size="sm" onClick={() => window.location.assign('/admin/invitations')}>{t('admin.view')}</Button></div>)}</div></CardContent></Card>
      </section>
      <section className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <Card><CardContent><AdminSectionTitle title={t('admin.recentOrders')} /><AdminTable headers={[t('admin.order'), t('admin.customer'), t('admin.status'), t('admin.total')]}>{dashboard.recentOrders.map((order) => <tr key={order.id}><AdminTableCell><span className="font-bold">#{order.id.replace('order-', '')}</span><span className="mt-1 block text-xs text-brand-primary/45">{order.createdAt}</span></AdminTableCell><AdminTableCell>{order.customerName}</AdminTableCell><AdminTableCell><AdminStatusBadge status={order.status} /></AdminTableCell><AdminTableCell>{formatSiteMoney(order.total, i18n.language)}</AdminTableCell></tr>)}</AdminTable></CardContent></Card>
        <Card><CardContent><AdminSectionTitle title={t('admin.recentActivity')} /><div className="space-y-4">{dashboard.recentActivity.map((item) => <div className="flex gap-3" key={item.id}><span className="mt-1 size-2 shrink-0 rounded-full bg-brand-gold" /><div><p className="text-sm font-bold text-brand-dark">{localized(item.title)}</p><p className="mt-1 text-xs leading-5 text-brand-primary/55">{localized(item.description)}</p><p className="mt-1 text-[0.65rem] text-brand-primary/40">{item.createdAt.replace('T', ' ').replace('Z', '')}</p></div></div>)}</div></CardContent></Card>
      </section>
    </div>
  )
}
