import { lazy, Suspense } from 'react'
import { CalendarPlus, Check, Copy, Eye, Heart, Inbox, MailOpen, MapPin, Share2, UserRound, UsersRound, X, type LucideIcon } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { SeoMeta } from '@/components/shared'
import { AttendanceSummary } from '@/components/customer/dashboard-cards'
import { EmptyState, SectionHeading, WorkspaceState } from '@/components/customer/workspace-ui'
import { LazyCustomerTrend } from '@/components/customer/LazyCustomerTrend'
import { getCustomerAnalytics, type AnalyticsRange } from '@/services/customer-dashboard.gateway'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { useCustomerWorkspace, useDashboardTranslation } from '@/features/customer/use-customer-workspace'
const CustomerBars = lazy(() => import('@/components/customer/CustomerBars'))

interface AnalyticsMetricItem {
  key: string
  label: string
  value: number
  Icon: LucideIcon
}

export default function CustomerAnalyticsPage() {
  const { customerId, result } = useCustomerWorkspace(), { t, number } = useDashboardTranslation(), [params, setParams] = useSearchParams()
  const revision = useInvitationDataStore((state) => state.revision)
  const data = result?.data
  const preset = (['today', '7', '30', 'all', 'custom'].includes(params.get('range') ?? '') ? params.get('range') : '7') as AnalyticsRange['preset']
  const range = { preset, from: params.get('from') ?? undefined, to: params.get('to') ?? undefined }
  const query = useQuery({ queryKey: ['customer-analytics', customerId, data?.invitation.id, range, revision], queryFn: () => getCustomerAnalytics(customerId, data!.invitation.id, range), enabled: Boolean(data), retry: false })
  if (!data) return <WorkspaceState />
  const change = (key: string, value: string) => setParams((current) => { current.set(key, value); return current }, { replace: true })
  const analytics = query.data?.analytics, attendance = query.data?.attendance
  const rsvpEnabled = data.invitation.enabledFeatures?.includes('rsvp')
  const stats: AnalyticsMetricItem[] = analytics ? [
    { key: 'visits', label: 'visits', value: analytics.visits, Icon: Eye },
    { key: 'unique', label: 'unique', value: analytics.estimatedUnique, Icon: UserRound },
    { key: 'opened', label: 'p2.opened', value: analytics.opened ?? 0, Icon: MailOpen },
    ...(rsvpEnabled ? [
      { key: 'received', label: 'p2.received', value: analytics.received ?? 0, Icon: Inbox },
      { key: 'confirmed', label: 'confirmed', value: attendance?.attending ?? 0, Icon: Check },
      { key: 'expected', label: 'expected', value: attendance?.expected ?? 0, Icon: UsersRound },
      { key: 'declined', label: 'declined', value: attendance?.declined ?? 0, Icon: X },
    ] : []),
    ...(data.messages.length || data.invitation.enabledFeatures?.includes('guestbook') ? [{ key: 'messageCount', label: 'messageCount', value: analytics.congratulations ?? 0, Icon: Heart }] : []),
    ...(data.invitation.enabledFeatures?.includes('location_map') && data.invitation.event.mapUrl ? [{ key: 'map', label: 'map', value: analytics.map, Icon: MapPin }] : []),
    ...(data.invitation.enabledFeatures?.includes('add_to_calendar') ? [{ key: 'calendar', label: 'calendar', value: analytics.calendar, Icon: CalendarPlus }] : []),
    { key: 'share', label: 'shareInteractions', value: analytics.share, Icon: Share2 },
    { key: 'copied', label: 'p2.copied', value: analytics.copied ?? 0, Icon: Copy },
  ] : []
  let running = 0
  const cumulative = analytics?.daily.map((day) => ({ ...day, responses: running += day.responses })) ?? []
  const bars = (points: { label: string; value: number }[], horizontal = true) => <Suspense fallback={<div className="cw-skeleton" style={{ height: 180 }} />}><CustomerBars data={points} horizontal={horizontal} /></Suspense>
  return <div className="cw-analytics">
    <SeoMeta title={`${t('p2.analyticsTitle')} | RIWAYA`} description={t('p2.analyticsSubtitle')} />
    <header className="cw-analytics-bar">
      <div className="cw-analytics-heading"><h1>{t('p2.analyticsTitle')}</h1><p>{t('p2.analyticsSubtitle')}</p></div>
      <div className="cw-filter-chips" aria-label={t('p2.range')}>{[{ value: 'today', key: 'today' }, { value: '7', key: 'seven' }, { value: '30', key: 'thirty' }, { value: 'all', key: 'allTime' }, { value: 'custom', key: 'custom' }].map((item) => <button key={item.value} type="button" aria-pressed={preset === item.value} onClick={() => change('range', item.value)}>{t(`p2.${item.key}`)}</button>)}</div>
    </header>
    {preset === 'custom' && <div className="cw-form cw-form-grid cw-date-range"><label>{t('p2.from')}<input type="date" lang="en-GB" dir="ltr" value={range.from ?? ''} onChange={(event) => change('from', event.target.value)} /></label><label>{t('p2.to')}<input type="date" lang="en-GB" dir="ltr" value={range.to ?? ''} onChange={(event) => change('to', event.target.value)} /></label></div>}
    {query.isPending ? <div className="cw-skeleton" style={{ height: 260 }} role="status" aria-label={t('loading')} /> : query.isError ? <EmptyState title={t('p2.invalidRange')}><button className="cw-button cw-button--outline" type="button" onClick={() => void query.refetch()}>{t('retry')}</button></EmptyState> : analytics && attendance && <>
      <div className="cw-analytics-metrics">{stats.map(({ key, label, value, Icon }) => <article className="cw-metric-card" key={label} data-metric={key}><div className="cw-metric-top"><span className="cw-metric-label">{t(label)}</span><span className="cw-metric-icon" aria-hidden="true"><Icon size={16} strokeWidth={1.6} /></span></div><strong className="cw-number">{number(value)}</strong></article>)}</div>
      <p className="cw-note">{t('p2.estimateNote')} {t('p2.clickNote')}</p>
      <p className="cw-note">{t('p2.rangeNote')}</p>
      {analytics.insights && analytics.insights.length > 0 && <section className="cw-panel cw-insights"><SectionHeading title={t('p2.insights')} /><ul>{analytics.insights.map((insight) => <li key={insight.key}>{t(`p2.${insight.key}`, { count: insight.count, hour: insight.hour !== undefined ? `${number(insight.hour)}:00` : '' })}</li>)}</ul></section>}
      {analytics.visits === 0 && !analytics.received ? <EmptyState title={t('emptyAnalytics')} description={t('emptyAnalyticsHint')} /> : <div className="cw-overview-grid"><section className="cw-panel"><SectionHeading title={t('dailyViews')} /><LazyCustomerTrend data={analytics.daily} /></section>{rsvpEnabled && <section className="cw-panel"><SectionHeading title={t('dailyResponses')} /><LazyCustomerTrend data={analytics.daily} metric="responses" /></section>}{rsvpEnabled && <AttendanceSummary summary={attendance} invitationId={data.invitation.id} />}{Boolean(analytics.breakdown?.length) && <section className="cw-panel"><SectionHeading title={t('p2.interactions')} />{bars(analytics.breakdown!.map((item) => ({ label: t(`p2.eventNames.${item.type}`), value: item.value })))}</section>}<section className="cw-panel"><SectionHeading title={t('activeHours')} />{bars(analytics.hours.map((hour) => ({ label: number(hour.hour), value: hour.views })), false)}<p className="cw-note">{t('hoursHint')}</p></section>{rsvpEnabled && <section className="cw-panel"><SectionHeading title={t('p2.responseEvents')} /><LazyCustomerTrend data={cumulative} metric="responses" /></section>}</div>}
    </>}
  </div>
}
