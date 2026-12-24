import { ArrowUpLeft, Check, CheckCheck, Heart, LockKeyhole, Mail, MessageCircle, PencilLine, UsersRound, X } from 'lucide-react'
import { Link } from 'react-router'
import { useNavigate } from 'react-router'
import type { AttendanceSummary as AttendanceSummaryData, DashboardActivity, GuestMessage } from '@/features/customer/dashboard-types'
import { useCustomerAction, useCustomerWorkspace, useDashboardTranslation } from '@/features/customer/use-customer-workspace'
import { updateDashboardMessage } from '@/services/customer-dashboard.gateway'
import { EmptyState, EnvelopeFlap, SectionHeading, SmallHeart } from './workspace-ui'

export function AttendanceSummary({ summary, invitationId }: { summary: AttendanceSummaryData; invitationId: string }) {
  const { t, number } = useDashboardTranslation()
  const statuses: ('attending' | 'declined' | 'maybe' | 'pending')[] = ['attending', 'declined', 'maybe']
  if (summary.hasGuestList) statuses.push('pending')
  let end = 0
  const segments = statuses.map(status => {
    const start = end
    end += summary.denominator ? summary[status] / summary.denominator * 100 : 0
    return `var(--cw-response-${status}) ${start}% ${end}%`
  }).join(', ')
  return <section className="cw-panel cw-attendance-summary">
    <SectionHeading title={t('summary')} to={`/dashboard/invitations/${invitationId}/rsvp`} label={t('allResponses')} />
    {summary.denominator > 0 ? <div className="cw-summary-body">
      <div className="cw-attendance-ring" style={{ background: `conic-gradient(from -90deg, ${segments})` }} aria-hidden="true"><div><strong className="cw-number">{number(summary.attending / summary.denominator, { style: 'percent', maximumFractionDigits: 0 })}</strong><span>{t('confirmationRate')}</span></div></div>
      <div className="cw-summary-legend">{statuses.map(status => {
        const count = summary[status]
        return <Link to={`/dashboard/invitations/${invitationId}/rsvp?status=${status}`} key={status}><span className={`cw-legend-dot cw-response-color--${status}`} /><span>{t(`response.${status}`)}</span><strong className="cw-number">{number(count)}</strong><small className="cw-number">{number(count / summary.denominator, { style: 'percent', maximumFractionDigits: 0 })}</small></Link>
      })}</div>
    </div> : <p className="cw-note">{t('emptyResponsesHint')}</p>}
    <p className="cw-denominator">{t(summary.hasGuestList ? 'listedDenominator' : 'publicDenominator', { count: summary.denominator })}</p>
    <div className="cw-companions"><UsersRound size={15} strokeWidth={1.4} /><span>{t('companions', { count: summary.companions })}</span>{summary.checkedIn > 0 && <span>{t('checkedIn')}: {number(summary.checkedIn)}</span>}</div>
  </section>
}
export function ActivityFeed({ activities }: { activities: DashboardActivity[] }) {
  const { t, language, relative } = useDashboardTranslation()
  const icons = { attending: Check, declined: X, maybe: UsersRound, edited: PencilLine, message: Heart, checkin: CheckCheck, status: Mail, capacity: UsersRound }
  if (!activities.length) return <EmptyState title={t('emptyActivity')} description={t('emptyActivityHint')} icon={<Mail size={24} strokeWidth={1.1} />} />
  return <ol className="cw-activity-feed">{activities.map((activity) => { const Icon = icons[activity.kind]; return <li key={activity.id}><span className={`cw-activity-icon cw-activity-icon--${activity.kind}`}><Icon size={16} strokeWidth={1.4} /></span><div><p><strong dir="auto">{language === 'en' ? activity.guestNameEn ?? activity.guestName : activity.guestName}</strong> {t(`action.${activity.kind}`)}</p>{activity.companions > 0 && <span>{t('companions', { count: activity.companions })}</span>}<time dateTime={activity.at}>{relative(activity.at)}</time></div></li> })}</ol>
}
export function WishCard({ message, compact = false, onOpen, onImage, selected, onSelect }: { message: GuestMessage; compact?: boolean; onOpen?: () => void; onImage?: () => void; selected?: boolean; onSelect?: (selected: boolean) => void }) {
  const { t, language, relative } = useDashboardTranslation()
  const { customerId } = useCustomerWorkspace()
  const run = useCustomerAction(), navigate = useNavigate()
  const open = () => onOpen ? onOpen() : navigate(`/dashboard/invitations/${message.invitationId}/guestbook?message=${message.id}`)
  return <article className={`cw-wish${message.isRead ? '' : ' is-unread'}${compact ? ' cw-wish--compact' : ''}`}><EnvelopeFlap compact={compact} /><div className="cw-wish-top"><span className="cw-wish-mark" aria-hidden="true">“</span>{onSelect && <label className="cw-message-select"><input type="checkbox" aria-label={`${t('p2.selectMessage')} · ${message.guestName}`} checked={selected} onChange={(event) => onSelect(event.target.checked)} /></label>}<div className="cw-wish-indicators">{!message.isRead && <span><i className="cw-unread-dot" />{t('unread')}</span>}{message.isPrivate && <span><LockKeyhole size={13} />{t('private')}</span>}{!message.isVisible && !message.isPrivate && <span>{t(message.isApproved ? 'hidden' : 'p2.review')}</span>}</div><button className={`cw-icon cw-favorite${message.isFavorite ? ' is-favorite' : ''}`} type="button" aria-pressed={message.isFavorite} aria-label={`${t(message.isFavorite ? 'unfavorite' : 'favorite')} · ${message.guestName}`} onClick={() => void run(() => updateDashboardMessage(customerId, message.invitationId, message.id, { isFavorite: !message.isFavorite }))}><SmallHeart filled={message.isFavorite} /></button></div><button className="cw-wish-reading" type="button" onClick={open} aria-label={`${t('p2.readMessage')} · ${message.guestName}`}><blockquote dir="auto">{language === 'en' ? message.messageEn ?? message.message : message.message}</blockquote><div className="cw-wish-author"><span className="cw-author-line" /><strong dir="auto">{language === 'en' ? message.guestNameEn ?? message.guestName : message.guestName}</strong><time dateTime={message.createdAt}>{relative(message.createdAt)}</time></div></button>{!compact && <div className="cw-wish-actions"><button className="cw-text-link" type="button" onClick={open}>{t('p2.readMessage')}</button>{onImage && <button className="cw-text-link" type="button" onClick={onImage}>{t('p2.saveImage')}</button>}<span className="cw-note">{t(`p2.sources.${message.source ?? 'guestbook'}`)}</span></div>}</article>
}export function WishesEmpty() {
  const { t } = useDashboardTranslation()
  return <EmptyState title={t('emptyWishes')} description={t('emptyWishesHint')} icon={<MessageCircle size={24} strokeWidth={1.2} />} />
}
export function InlineArrow() { return <ArrowUpLeft className="cw-directional" size={17} strokeWidth={1.3} aria-hidden="true" /> }
