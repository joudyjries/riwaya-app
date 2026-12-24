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
  return <div className={`cw-chart${compact ? ' cw-chart--compact' : ''}`}><div role="img" aria-label={t('chartLabel', { title, count })}><ResponsiveContainer width="100%" height={compact ? 118 : 178} minWidth={0}><AreaChart data={data} margin={{ top: 12, left: 4, right: 4, bottom: 0 }} accessibilityLayer><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#735481" stopOpacity={.56} /><stop offset="100%" stopColor="#91749F" stopOpacity={.12} /></linearGradient></defs><XAxis dataKey="date" tickFormatter={(value: string) => date(value, { month: 'short', day: 'numeric', year: undefined })} hide={compact} axisLine={false} tickLine={false} tick={{ fill: '#594362', fontSize: 11, fontFamily: '"El Messiri", sans-serif' }} interval="preserveStartEnd" minTickGap={45} /><Tooltip cursor={{ stroke: 'rgba(185, 152, 94, 0.55)', strokeDasharray: '3 5' }} labelFormatter={(value) => date(String(value))} formatter={(value) => [number(Number(value)), title]} contentStyle={{ background: '#E6D8ED', border: '1px solid rgba(36, 18, 48, 0.14)', borderRadius: 12, color: '#241230', fontFamily: '"El Messiri", sans-serif', fontSize: 12, boxShadow: '0 8px 24px rgba(36, 18, 48, 0.16)' }} itemStyle={{ color: '#241230', fontWeight: 600 }} /><Area type="monotone" dataKey={metric} stroke="#F4D9A4" strokeWidth={2.8} fill={`url(#${id})`} isAnimationActive={!reduce} animationDuration={260} dot={false} activeDot={{ r: 5, fill: '#F4D9A4', stroke: '#241230', strokeWidth: 2 }} /></AreaChart></ResponsiveContainer></div>{!compact && <details className="cw-chart-data"><summary>{t('chartTable')}</summary><dl>{data.map((item) => <div key={item.date}><dt>{date(item.date, { year: undefined })}</dt><dd className="cw-number">{number(item[metric])}</dd></div>)}</dl></details>}</div>
}
