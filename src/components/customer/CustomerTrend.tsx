import { useId } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { useReducedMotion } from 'motion/react'
import { useDashboardTranslation } from '@/features/customer/use-customer-workspace'

interface TrendProps { data: { date: string; views: number; responses: number }[]; metric?: 'views' | 'responses'; compact?: boolean }
export default function CustomerTrend({ data, metric = 'views', compact = false }: TrendProps) {
  const id = useId().replaceAll(':', '')
  const { t, number, date } = useDashboardTranslation()
  const reduce = useReducedMotion()
  const title = t(metric === 'views' ? 'dailyViews' : 'dailyResponses')
  const count = data.reduce((sum, item) => sum + item[metric], 0)
  return <div className={`cw-chart${compact ? ' cw-chart--compact' : ''}`}><div role="img" aria-label={t('chartLabel', { title, count })}><ResponsiveContainer width="100%" height={compact ? 115 : 165} minWidth={0}><AreaChart data={data} margin={{ top: 10, left: 3, right: 3, bottom: 0 }} accessibilityLayer><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#E6C283" stopOpacity={.22} /><stop offset="100%" stopColor="#E6C283" stopOpacity={.01} /></linearGradient></defs><XAxis dataKey="date" tickFormatter={(value: string) => date(value, { month: 'short', day: 'numeric', year: undefined })} hide={compact} axisLine={false} tickLine={false} tick={{ fill: '#A6959D', fontSize: 10, fontFamily: 'Jost, system-ui, sans-serif' }} interval="preserveStartEnd" minTickGap={45} /><Tooltip cursor={{ stroke: 'rgba(243, 218, 176, 0.25)', strokeDasharray: '3 5' }} labelFormatter={(value) => date(String(value))} formatter={(value) => [number(Number(value)), title]} contentStyle={{ background: '#251923', border: '1px solid rgba(243, 218, 176, 0.16)', borderRadius: 10, color: '#FAF3EA', fontFamily: 'inherit', fontSize: 12 }} itemStyle={{ color: '#F3DAB0' }} /><Area type="monotone" dataKey={metric} stroke="#E6C283" strokeWidth={1.8} fill={`url(#${id})`} isAnimationActive={!reduce} animationDuration={260} dot={false} activeDot={{ r: 3.5, fill: '#F3DAB0', stroke: '#1B1219', strokeWidth: 2 }} /></AreaChart></ResponsiveContainer></div>{!compact && <details className="cw-chart-data"><summary>{t('chartTable')}</summary><dl>{data.map((item) => <div key={item.date}><dt>{date(item.date, { year: undefined })}</dt><dd className="cw-number">{number(item[metric])}</dd></div>)}</dl></details>}</div>
}
