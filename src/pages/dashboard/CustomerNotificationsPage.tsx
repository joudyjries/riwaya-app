import { useState } from 'react'
import { Bell } from 'lucide-react'
import { Link } from 'react-router'
import { useCustomerAction, useCustomerWorkspace, useDashboardTranslation } from '@/features/customer/use-customer-workspace'
import { useCustomerDashboardStore } from '@/stores/customer-dashboard.store'
import { markAllCustomerNotifications } from '@/services/customer-dashboard.gateway'
import { eventDateKey } from '@/features/customer/customer-domain'
import { EmptyState, PageHeading, WorkspaceState } from '@/components/customer/workspace-ui'

export default function CustomerNotificationsPage() {
  const { customerId, result, invitationId } = useCustomerWorkspace(), { t, language, date, relative } = useDashboardTranslation(), run = useCustomerAction()
  const markRead = useCustomerDashboardStore((state) => state.markNotificationRead)
  const [type, setType] = useState(''), [unreadOnly, setUnreadOnly] = useState(false)
  if (!result) return <WorkspaceState />
  const items = result.notifications.filter((notification) => (!type || notification.kind === type) && (!unreadOnly || !notification.isRead))
  const groups = new Map<string, typeof items>()
  for (const notification of items) { const day = eventDateKey(notification.createdAt); groups.set(day, [...(groups.get(day) ?? []), notification]) }
  return <div><PageHeading title={t('notifications')} description={t('notificationsHint')} actions={<button className="cw-button cw-button--outline" type="button" disabled={!result.notifications.some((notification) => !notification.isRead)} onClick={() => void run(() => markAllCustomerNotifications(customerId, invitationId), 'p2.markedRead')}>{t('markAllRead')}</button>} /><div className="cw-form cw-form-grid"><label>{t('p2.notificationType')}<select value={type} onChange={(event) => setType(event.target.value)}><option value="">{t('all')}</option>{['rsvp_new', 'rsvp_updated', 'declined', 'congratulations', 'private_message', 'status', 'capacity'].map((value) => <option value={value} key={value}>{t(`p2.notificationKinds.${value}`)}</option>)}</select></label><label className="cw-check-row"><input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} />{t('unread')}</label></div>{items.length ? [...groups].map(([day, notifications]) => <section key={day} className="cw-notification-day"><h2>{day === eventDateKey(new Date()) ? t('p2.today') : date(day)}</h2><div className="cw-notification-list">{notifications.map((notification) => <Link className={notification.isRead ? '' : 'is-unread'} key={notification.id} to={notification.href} onClick={() => markRead(notification.id)}><Bell size={18} strokeWidth={1.4} /><span><strong>{notification.title[language]}</strong><span>{notification.description[language]}</span><time dateTime={notification.createdAt}>{relative(notification.createdAt)}</time></span>{!notification.isRead && <i className="cw-unread-dot" aria-label={t('unread')} />}</Link>)}</div></section>) : <EmptyState title={t('noNotifications')} />}</div>
}
