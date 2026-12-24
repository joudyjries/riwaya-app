import { Bell, CalendarHeart, ChartNoAxesCombined, ChevronDown, CircleHelp, CreditCard, ExternalLink, Globe2, Heart, House, LayoutGrid, LogOut, Package, UserRound, UsersRound } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import '@/features/customer/dashboard-copy'
import '@/features/customer/customer-dashboard.css'
import { CustomerBrand, CustomerSheet, EmptyState, SidebarOrnament } from '@/components/customer/workspace-ui'
import { InvitationSwitcher } from '@/components/customer/InvitationSwitcher'
import { CustomerWorkspaceContext } from '@/features/customer/workspace-context'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { useDashboardTranslation } from '@/features/customer/use-customer-workspace'
import { getCustomerCatalog, getCustomerWorkspace } from '@/services/customer-dashboard.gateway'
import { useCustomerDashboardStore } from '@/stores/customer-dashboard.store'
import { useLocaleStore } from '@/stores/locale.store'

export function CustomerLayout({ previewControls, onSignOut, signOutPending = false }: { previewControls?: ReactNode; onSignOut?: () => void; signOutPending?: boolean } = {}) {
  const { t, language } = useDashboardTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const customerId = useCustomerDashboardStore((state) => state.demoCustomerId)
  const preference = useCustomerDashboardStore((state) => state.selectedByCustomer[customerId])
  const revision = useCustomerDashboardStore((state) => state.revision)
  const persistence = useInvitationDataStore((state) => state.persistence)
  const [online, setOnline] = useState(() => navigator.onLine)
  const select = useCustomerDashboardStore((state) => state.selectInvitation)
  const markRead = useCustomerDashboardStore((state) => state.markNotificationRead)
  const setLanguage = useLocaleStore((state) => state.setLanguage)
  const [sheet, setSheet] = useState<'account' | 'switcher' | 'notifications' | 'demo' | 'logout' | null>(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const ownInvitations = getCustomerCatalog(customerId).invitations
  const rawPathId = location.pathname.match(/^\/dashboard\/invitations\/([^/]+)/)?.[1]
  const pathId = rawPathId === 'invitation-02' ? 'central-safha-graduation' : rawPathId
  const invitationId = pathId ?? (ownInvitations.some((invitation) => invitation.id === preference) ? preference : ownInvitations[0]?.id)
  const query = useQuery({
    queryKey: ['customer-dashboard', customerId, invitationId ?? 'none', revision],
    queryFn: () => getCustomerWorkspace(customerId, invitationId),
    placeholderData: (previous) => previous?.customer.customerId === customerId && previous?.data?.invitation.id === invitationId ? previous : undefined,
    retry: false, gcTime: 60000,
  })
  const result = query.data
  const customer = result?.customer ?? getCustomerCatalog(customerId).customer!
  const activeInvitation = result?.data?.invitation ?? ownInvitations.find((item) => item.id === invitationId)
  const base = `/dashboard/invitations/${invitationId ?? 'none'}`
  const unread = result?.notifications.filter((notification) => !notification.isRead).length ?? 0
  const items = [
    { key: 'home', href: '/dashboard', Icon: House, active: location.pathname === '/dashboard' },
    { key: 'attendance', href: invitationId ? `${base}/rsvp` : '/dashboard/attendance', Icon: UsersRound, active: /\/(rsvp|guests|attendance)$/.test(location.pathname) },
    { key: 'wishes', href: invitationId ? `${base}/guestbook` : '/dashboard/wishes', Icon: Heart, active: /\/(guestbook|wishes)$/.test(location.pathname) },
    { key: 'analytics', href: '/dashboard/analytics', Icon: ChartNoAxesCombined, active: location.pathname === '/dashboard/analytics' },
    { key: 'event', href: invitationId ? base : '/dashboard/event', Icon: CalendarHeart, active: Boolean(rawPathId && !/\/(rsvp|guests|guestbook)$/.test(location.pathname)) || location.pathname === '/dashboard/event' },
  ]
  const notify = (message: string) => { setToast(message); if (toastTimer.current) clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 3500) }
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current) }, [])
  useEffect(() => { const update = () => setOnline(navigator.onLine); window.addEventListener('online', update); window.addEventListener('offline', update); return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) } }, [])
  useEffect(() => { if (pathId && getCustomerCatalog(customerId).invitations.some((invitation) => invitation.id === pathId)) select(customerId, pathId) }, [customerId, pathId, select])
  const selectInvitation = (id: string) => {
    if (!ownInvitations.some((invitation) => invitation.id === id)) return
    select(customerId, id)
    if (rawPathId) navigate(location.pathname.replace(`/invitations/${rawPathId}`, `/invitations/${id}`) + location.search)
    setSheet(null)
  }
  const primaryNav = (desktop = false) => <nav className={desktop ? 'cw-sidebar-nav' : 'cw-bottom-nav'} aria-label={t('navigation')}>{items.map(({ key, href, Icon, active }) => <Link key={key} to={href} aria-current={active ? 'page' : undefined} className={active ? 'is-active' : ''}><span className="cw-nav-icon"><Icon size={desktop ? 20 : 21} strokeWidth={active ? 1.8 : 1.4} />{active && <motion.span layoutId={desktop ? 'customer-desktop-active' : 'customer-mobile-active'} className="cw-nav-indicator" transition={{ duration: reduce ? 0 : .24 }} />}</span><span>{t(key)}</span></Link>)}</nav>
  return <CustomerWorkspaceContext.Provider value={{ customerId, invitationId, result, loading: query.isPending, error: query.isError, retry: () => { void query.refetch() }, selectInvitation, notify }}><div className="customer-workspace" dir={language === 'ar' ? 'rtl' : 'ltr'}>
    <a className="cw-skip" href="#customer-main">{t('home')}</a>
    <aside className="cw-sidebar"><CustomerBrand /><p className="cw-sidebar-caption">{t('workspace')}</p>{primaryNav(true)}<div className="cw-sidebar-secondary"><Link to="/dashboard/profile"><UserRound size={18} />{t('account')}</Link><Link to="/dashboard/support"><CircleHelp size={18} />{t('help')}</Link><Link to="/"><ExternalLink size={17} />{t('viewSite')}</Link></div><div className="cw-sidebar-signature"><span aria-hidden="true"><SidebarOrnament /></span><p>{t('yourStory')}</p></div></aside>
    <div className="cw-body"><header className="cw-header"><div className="cw-header-inner"><div className="cw-mobile-brand"><CustomerBrand compact /></div><div className="cw-desktop-context"><span className="cw-eyebrow">{t('workspace')}</span><span>{activeInvitation?.event.title[language] ?? t('brand')}</span></div>{previewControls}<div className="cw-header-actions"><button className="cw-icon cw-bell" type="button" onClick={() => setSheet('notifications')} aria-label={`${t('notifications')}${unread ? ` (${unread})` : ''}`}><Bell size={20} strokeWidth={1.4} />{unread > 0 && <span className="cw-unread-dot" />}</button><button className="cw-avatar" type="button" onClick={() => setSheet('account')} aria-label={t('account')}>{customer.name[language].trim().slice(0, 1)}</button></div></div>{ownInvitations.length > 1 && <button className="cw-switcher-trigger" type="button" onClick={() => setSheet('switcher')} aria-label={t('switchInvitation')}><CalendarHeart size={16} strokeWidth={1.3} /><span>{activeInvitation?.event.title[language] ?? t('chooseInvitation')}</span><ChevronDown size={15} /></button>}</header>
    <main id="customer-main" className={`cw-main${/\/dashboard\/(orders|payments)/.test(location.pathname) ? ' cw-legacy' : ''}`}><motion.div key={`${location.pathname}:${customerId}`} initial={reduce ? false : { opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24 }}>{persistence !== 'persistent' && <p className="cw-inline-warning" role="alert">{t('p2.storageWarning')}</p>}{!online && <p className="cw-inline-warning" role="status">{t('p2.offline')}</p>}<Outlet /></motion.div><p className="cw-footer-note">RIWAYA <span aria-hidden="true">·</span> {t('p2.localMode')}</p></main></div>{primaryNav()}
    <CustomerSheet open={sheet === 'switcher'} onClose={() => setSheet(null)} title={t('chooseInvitation')}><InvitationSwitcher invitations={result?.invitations ?? ownInvitations} selectedId={invitationId} onSelect={selectInvitation} /></CustomerSheet>
    <CustomerSheet open={sheet === 'account'} onClose={() => setSheet(null)} title={t('account')}><div className="cw-account-person"><span className="cw-avatar cw-avatar--large">{customer.name[language].slice(0, 1)}</span><div><strong>{customer.name[language]}</strong><span dir="ltr">{customer.email}</span></div></div><div className="cw-account-links">{[{ key: 'account', href: '/dashboard/profile', Icon: UserRound }, { key: 'invitations', href: '/dashboard/invitations', Icon: LayoutGrid }, { key: 'orders', href: '/dashboard/orders', Icon: Package }, { key: 'payments', href: '/dashboard/payments', Icon: CreditCard }].map(({ key, href, Icon }) => <Link key={key} to={href} onClick={() => setSheet(null)}><Icon size={19} strokeWidth={1.4} /><span>{t(key)}</span></Link>)}<div className="cw-language-row"><span><Globe2 size={19} strokeWidth={1.4} />{t('language')}</span><div className="cw-language-toggle"><button type="button" lang="ar" aria-pressed={language === 'ar'} onClick={() => setLanguage('ar')}>العربية</button><button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button></div></div><Link to="/dashboard/support" onClick={() => setSheet(null)}><CircleHelp size={19} strokeWidth={1.4} />{t('help')}</Link><button type="button" onClick={() => setSheet('logout')}><LogOut size={19} strokeWidth={1.4} />{t('logout')}</button></div>{!onSignOut && <button className="cw-demo-link" type="button" onClick={() => setSheet('demo')}>{t('demoAccounts')}</button>}</CustomerSheet>
    <CustomerSheet open={sheet === 'notifications'} onClose={() => setSheet(null)} title={t('notifications')}><p className="cw-note">{t('notificationsHint')}</p><Link className="cw-text-link" to="/dashboard/notifications" onClick={() => setSheet(null)}>{t('more')}</Link><div className="cw-notification-list">{result?.notifications.length ? result.notifications.map((notification) => <Link key={notification.id} to={notification.href} className={!notification.isRead ? 'is-unread' : ''} onClick={() => { markRead(notification.id); setSheet(null) }}><Bell size={17} strokeWidth={1.4} /><span><strong>{notification.title[language]}</strong><span>{notification.description[language]}</span></span>{!notification.isRead && <i className="cw-unread-dot" />}</Link>) : <EmptyState title={t('noNotifications')} />}</div></CustomerSheet>
    <CustomerSheet open={sheet === 'demo'} onClose={() => setSheet(null)} title={t('demoAccounts')}><p className="cw-note">{t('demoHint')}</p><div className="cw-account-links">{Object.values(useInvitationDataStore.getState().data.customers).filter((item) => ['customer-01', 'customer-02', 'customer-empty'].includes(item.customerId)).map((item, index) => <button key={item.customerId} type="button" aria-pressed={item.customerId === customerId} onClick={() => { useCustomerDashboardStore.getState().switchCustomer(item.customerId); navigate('/dashboard'); setSheet(null) }}><UserRound size={19} /><span>{t(['demoMulti', 'demoSingle', 'demoEmpty'][index])}</span>{customerId === item.customerId && <span className="cw-unread-dot" />}</button>)}</div></CustomerSheet>
    <CustomerSheet open={sheet === 'logout'} onClose={() => setSheet(null)} title={t('logout')}><p className="cw-note">{onSignOut ? (language === 'ar' ? 'سيتم تسجيل الخروج من حسابك الحقيقي وإنهاء جلستك الحالية.' : 'This signs you out of your real account and ends the current session.') : t('logoutHint')}</p>{onSignOut ? <button className="cw-button cw-button--gold" type="button" disabled={signOutPending} onClick={onSignOut}>{t('logout')}</button> : <Link className="cw-button cw-button--gold" to="/">{t('backToSite')}</Link>}</CustomerSheet>
    {toast && <div className="cw-toast" role="status" key={toast}>{toast}</div>}
  </div></CustomerWorkspaceContext.Provider>
}
