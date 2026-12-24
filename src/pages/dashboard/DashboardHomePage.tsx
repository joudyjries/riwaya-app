import { ArrowUpLeft, Check, Eye, Heart, UserRound, UsersRound, X } from 'lucide-react'
import { Link } from 'react-router'
import { SeoMeta } from '@/components/shared'
import { ActivityFeed, AttendanceSummary, WishCard, WishesEmpty } from '@/components/customer/dashboard-cards'
import { AnimatedNumber, FeaturedInvitation, SectionHeading, WorkspaceState } from '@/components/customer/workspace-ui'
import { LazyCustomerTrend } from '@/components/customer/LazyCustomerTrend'
import { useCustomerWorkspace, useDashboardTranslation } from '@/features/customer/use-customer-workspace'

export default function DashboardHomePage() {
  const { result } = useCustomerWorkspace()
  const { t, language, number } = useDashboardTranslation()
  const data = result?.data
  if (!data) return <WorkspaceState />
  const base = `/dashboard/invitations/${data.invitation.id}`
  const stats = [
    { key: 'expected', value: data.attendance.expected, hint: 'withCompanions', Icon: UsersRound, to: `${base}/rsvp?status=attending` },
    { key: 'confirmed', value: data.attendance.attending, hint: 'confirmedHint', Icon: Check, to: `${base}/rsvp?status=attending` },
    { key: 'declined', value: data.attendance.declined, hint: 'declinedHint', Icon: X, to: `${base}/rsvp?status=declined` },
    { key: 'messageCount', value: data.messages.length, hint: 'wishesHint', Icon: Heart, to: `${base}/guestbook` },
  ].filter(item => item.key === 'messageCount' ? data.messages.length > 0 || data.invitation.enabledFeatures?.includes('guestbook') : data.invitation.enabledFeatures?.includes('rsvp'))

  return <div className="cw-home">
    <SeoMeta title={`${t('home')} | RIWAYA`} description={t('greetingHint')} />
    <header className="cw-home-heading"><div><h1>{t('greeting', { name: result.customer.name[language].split(' ')[0] })}<span className="cw-greeting-star" aria-hidden="true">✦</span></h1><p>{t('greetingHint')}</p></div></header>
    <FeaturedInvitation invitation={data.invitation} />
    {stats.length > 0 && <section className="cw-numbers-section" aria-label={t('numbers')}>
      <div className="cw-stats">{stats.map(({ key, value, hint, Icon, to }) => <Link className={`cw-stat${key === 'expected' ? ' cw-stat--featured' : ''}`} to={to} key={key} data-stat={key}>
        <span className="cw-stat-top"><span>{t(key)}</span><Icon size={17} strokeWidth={1.6} /></span>
        <AnimatedNumber value={value} />
        <span className="cw-stat-bottom"><small>{t(hint)}</small><ArrowUpLeft className="cw-directional" size={13} strokeWidth={1.5} /></span>
      </Link>)}</div>
    </section>}
    <div className="cw-overview-grid cw-overview-grid--triple">
      {data.invitation.enabledFeatures?.includes('rsvp') && <AttendanceSummary summary={data.attendance} invitationId={data.invitation.id} />}
      <section className="cw-panel cw-views">
        <SectionHeading title={t('engagement')} to="/dashboard/analytics" label={t('allAnalytics')} />
        <div className="cw-view-stats">
          <div><span className="cw-view-badge" aria-hidden="true"><Eye size={16} strokeWidth={1.6} /></span><div className="cw-view-copy"><Link to="/dashboard/analytics" className="cw-number">{number(data.analytics.visits)}</Link><span>{t('visits')}</span></div></div>
          <div><span className="cw-view-badge" aria-hidden="true"><UserRound size={16} strokeWidth={1.6} /></span><div className="cw-view-copy"><strong className="cw-number">{number(data.analytics.estimatedUnique)}</strong><span>{t('unique')}</span></div></div>
        </div>
        <LazyCustomerTrend data={data.analytics.daily.slice(-7)} compact />
        <div className="cw-chart-caption"><span>{t('lastSeven')}</span><strong>{number(data.analytics.lastSevenDays)} <span>{t('visits')}</span></strong></div>
      </section>
      <section className="cw-panel cw-activity-panel">
        <SectionHeading title={t('activity')} to="/dashboard/activity" label={t('allActivity')} />
        <ActivityFeed activities={data.activity.slice(0, 3)} />
      </section>
    </div>
    <div className="cw-overview-grid cw-overview-grid--wishes">
      <section className="cw-words-preview">
        <SectionHeading title={t('words')} to={`${base}/guestbook`} label={t('allWishes')} />
        {data.messages.length ? <div className="cw-wishes-list cw-wishes-list--horizontal">{data.messages.slice(0, 2).map(message => <WishCard key={message.id} message={message} compact />)}</div> : <WishesEmpty />}
      </section>
    </div>
  </div>
}
