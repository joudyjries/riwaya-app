import { SITE_CURRENCY, formatMoney } from '@/config/currency'
import { useState } from 'react'
import { Download, FileBarChart } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { AdminDemoBadge, AdminPageHeader, AdminSectionTitle, AdminStatCard } from '@/components/admin/admin-components'
import { Button, Card, CardContent, Select, Toast } from '@/components/ui'
import { getAdminDashboard, exportRowsToCsv } from '@/services/admin.service'

export default function AdminReportsPage() {
  const { t, i18n } = useTranslation()
  const [range, setRange] = useState('30d')
  const [toast, setToast] = useState<string | null>(null)
  const { data } = useQuery({ queryKey: ['admin-dashboard-reports', range], queryFn: () => getAdminDashboard(range as '7d' | '30d' | '90d') })
  if (!data) return <div><AdminPageHeader titleKey="admin.reports" descriptionKey="admin.reportsDescription" /><div className="skeleton h-80 rounded-card" /></div>
  const exportReport = () => { exportRowsToCsv(data.revenueSeries.map((row) => ({ ...row, currency: SITE_CURRENCY })), 'riwaya-revenue-report.csv'); setToast(t('admin.exportReady')) }
  return <div><AdminPageHeader titleKey="admin.reports" descriptionKey="admin.reportsDescription" actions={<div className="flex items-center gap-2"><AdminDemoBadge /><Select value={range} onChange={(event) => setRange(event.target.value)} options={[{ value: '7d', label: t('admin.last7Days') }, { value: '30d', label: t('admin.last30Days') }, { value: '90d', label: t('admin.last90Days') }]} className="h-10 min-w-36" /></div>} /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><AdminStatCard label={t('admin.metrics.revenue')} value={formatMoney(data.stats.revenue, i18n.language)} icon={<FileBarChart size={18} />} /><AdminStatCard label={t('admin.metrics.customers')} value={data.stats.customers} icon={<FileBarChart size={18} />} tone="gold" /><AdminStatCard label={t('admin.metrics.rsvp')} value={data.stats.rsvpConfirmed} icon={<FileBarChart size={18} />} tone="success" /><AdminStatCard label={t('admin.orders')} value={data.recentOrders.length} icon={<FileBarChart size={18} />} /></div><Card className="mt-5"><CardContent><AdminSectionTitle title={t('admin.revenueReport')} action={<Button variant="outline" size="sm" onClick={exportReport} leadingIcon={<Download size={15} />}>{t('admin.export')}</Button>} /><div className="h-80"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.revenueSeries}><CartesianGrid stroke="#E8E0D4" strokeDasharray="4 4" vertical={false} /><XAxis dataKey="date" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} /><Tooltip formatter={(value) => typeof value === 'number' ? formatMoney(value, i18n.language) : String(value ?? '')} /><Bar dataKey="revenue" fill="#C6A66B" radius={[6, 6, 0, 0]} name={t('admin.revenue')} /></BarChart></ResponsiveContainer></div></CardContent></Card><div className="mt-5 rounded-card border border-dashed border-brand-champagne p-4 text-sm leading-6 text-brand-primary/60">{t('admin.mockReportNote')}</div>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}</div>
}
