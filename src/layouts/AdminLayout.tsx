import { useState, type ComponentType, type FormEvent } from 'react'
import {
  BarChart3,
  Bell,
  CreditCard,
  ExternalLink,
  FileText,
  Globe2,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Tags,
  TicketPercent,
  UserCheck,
  UsersRound,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'

import '@/features/customer/dashboard-copy'
import '@/features/customer/customer-dashboard.css'
import '@/features/admin/admin-dashboard.css'
import { CustomerSheet, EmptyState, SidebarOrnament } from '@/components/customer/workspace-ui'
import { useLocaleStore } from '@/stores/locale.store'
import { useCurrentUser, useLogout } from '@/features/auth/auth-hooks'
import AdminBusinessBoundary from '@/features/auth/AdminBusinessBoundary'
import { useAdminStore } from '@/stores/admin.store'

interface AdminNavEntry {
  href: string
  labelKey: string
  Icon: ComponentType<{ size?: number; strokeWidth?: number }>
}

const primaryAdminNav: AdminNavEntry[] = [
  { href: '/admin/dashboard', labelKey: 'admin.dashboard', Icon: LayoutDashboard },
  { href: '/admin/templates', labelKey: 'admin.templates', Icon: LayoutGrid },
  { href: '/admin/customers', labelKey: 'admin.customers', Icon: UsersRound },
  { href: '/admin/orders', labelKey: 'admin.orders', Icon: ShoppingBag },
  { href: '/admin/invitations', labelKey: 'admin.invitations', Icon: Mail },
  { href: '/admin/categories', labelKey: 'admin.categories', Icon: Tags },
  { href: '/admin/guests', labelKey: 'admin.guests', Icon: UserCheck },
  { href: '/admin/packages', labelKey: 'admin.packages', Icon: Package },
  { href: '/admin/payments', labelKey: 'admin.payments', Icon: CreditCard },
  { href: '/admin/coupons', labelKey: 'admin.coupons', Icon: TicketPercent },
  { href: '/admin/content', labelKey: 'admin.content', Icon: FileText },
  { href: '/admin/media', labelKey: 'admin.media', Icon: ImageIcon },
  { href: '/admin/reports', labelKey: 'admin.reports', Icon: BarChart3 },
]

const mobileBottomNav: AdminNavEntry[] = [
  { href: '/admin/dashboard', labelKey: 'admin.dashboard', Icon: LayoutDashboard },
  { href: '/admin/templates', labelKey: 'admin.templates', Icon: LayoutGrid },
  { href: '/admin/customers', labelKey: 'admin.customers', Icon: UsersRound },
  { href: '/admin/orders', labelKey: 'admin.orders', Icon: ShoppingBag },
]

export function AdminLayout() {
  const { t } = useTranslation()
  const { t: tAuth } = useTranslation('accountAuth')
  const account = useCurrentUser()
  const logout = useLogout()
  const reduce = useReducedMotion()
  const navigate = useNavigate()
  const location = useLocation()
  const language = useLocaleStore((state) => state.language)
  const setLanguage = useLocaleStore((state) => state.setLanguage)
  const [sheet, setSheet] = useState<'menu' | 'account' | 'notifications' | 'logout' | null>(null)
  const [search, setSearch] = useState('')

  const showDemo = import.meta.env.DEV && import.meta.env.VITE_ENABLE_ADMIN_DEMO === 'true' && new URLSearchParams(location.search).get('demo') === '1'
  const notifications = useAdminStore((state) => state.notifications)
  const markNotificationRead = useAdminStore((state) => state.markNotificationRead)
  const unreadNotifications = showDemo ? notifications.filter((item) => !item.read).length : 0

  const isRouteActive = (href: string) =>
    location.pathname === href || (href !== '/admin/dashboard' && location.pathname.startsWith(`${href}/`))

  const activeNav =
    primaryAdminNav.find((item) => isRouteActive(item.href)) ??
    (isRouteActive('/admin/settings') ? { href: '/admin/settings', labelKey: 'admin.settings', Icon: Settings } : primaryAdminNav[0])

  const ActiveIcon = activeNav.Icon
  const adminName = account.data?.user.displayName ?? t('admin.adminUser')
  const adminEmail = account.data?.user.email ?? account.data?.user.phone ?? ''
  const adminInitial = adminName.trim().slice(0, 1).toUpperCase() || 'A'

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = search.trim()
    if (trimmed) {
      navigate(`/admin/templates?search=${encodeURIComponent(trimmed)}`)
    }
  }

  const handleSignOut = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        setSheet(null)
        navigate('/login', { replace: true })
      },
    })
  }

  return (
    <div className="customer-workspace admin-workspace" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <a className="cw-skip" href="#admin-main">
        {t('common.skipToContent')}
      </a>

      <aside className="cw-sidebar">
        <Link to="/admin/templates" aria-label={t('admin.title')} className="cw-brand">
          <span className="home-crest" aria-hidden="true" />
          <span className="home-wordmark" aria-hidden="true" />
        </Link>
        <p className="cw-sidebar-caption">{t('workspace.admin')}</p>

        <nav className="aw-sidebar-nav" aria-label={t('admin.title')}>
          {primaryAdminNav.map(({ href, labelKey, Icon }) => {
            const active = isRouteActive(href)
            return (
              <Link key={href} to={href} aria-current={active ? 'page' : undefined} className={active ? 'is-active' : ''}>
                <span className="cw-nav-icon">
                  <Icon size={17} strokeWidth={active ? 1.85 : 1.45} />
                  {active && (
                    <motion.span
                      layoutId="admin-desktop-active"
                      className="cw-nav-indicator"
                      transition={{ duration: reduce ? 0 : 0.22 }}
                    />
                  )}
                </span>
                <span>{t(labelKey)}</span>
              </Link>
            )
          })}
        </nav>

        <div className="cw-sidebar-secondary">
          <Link to="/admin/settings" className={isRouteActive('/admin/settings') ? 'font-bold text-[#f4d9a4]' : ''}>
            <Settings size={17} />
            {t('admin.settings')}
          </Link>
          <Link to="/">
            <ExternalLink size={16} />
            {t('admin.viewSite')}
          </Link>
          <button type="button" onClick={() => setSheet('logout')}>
            <LogOut size={17} />
            {tAuth('logout')}
          </button>
        </div>

        <div className="cw-sidebar-signature">
          <span aria-hidden="true">
            <SidebarOrnament />
          </span>
        </div>
      </aside>

      <div className="cw-body">
        <header className="cw-header">
          <div className="cw-header-inner">
            <div className="cw-mobile-brand">
              <Link to="/admin/templates" aria-label={t('admin.title')} className="cw-brand cw-brand--compact">
                <span className="home-crest" aria-hidden="true" />
                <span className="home-wordmark" aria-hidden="true" />
              </Link>
            </div>

            <div className="cw-desktop-context">
              <ActiveIcon size={15} strokeWidth={1.6} />
              <span>{t(activeNav.labelKey)}</span>
            </div>

            <form className="aw-header-search" onSubmit={handleSearch} role="search">
              <Search aria-hidden="true" size={15} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('admin.search')}
                aria-label={t('admin.search')}
              />
            </form>

            <div className="cw-header-actions">
              <button
                type="button"
                className="aw-lang-pill"
                onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
                aria-label={t('common.language')}
              >
                <Globe2 aria-hidden="true" size={14} />
                <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
              </button>
              <button
                className="cw-icon cw-bell"
                type="button"
                onClick={() => setSheet('notifications')}
                aria-label={`${t('admin.notifications')}${unreadNotifications ? ` (${unreadNotifications})` : ''}`}
              >
                <Bell size={19} strokeWidth={1.45} />
                {unreadNotifications > 0 && <span className="cw-unread-dot" />}
              </button>
              <button
                className="cw-avatar"
                type="button"
                onClick={() => setSheet('account')}
                aria-label={adminName}
              >
                {adminInitial}
              </button>
            </div>
          </div>
        </header>

        <main id="admin-main" className="cw-main">
          <motion.div
            key={location.pathname}
            initial={reduce ? false : { opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            <AdminBusinessBoundary>
              <Outlet />
            </AdminBusinessBoundary>
          </motion.div>
          <p className="cw-footer-note">
            RIWAYA <span aria-hidden="true">·</span> {t('workspace.admin')}
          </p>
        </main>
      </div>

      <nav className="cw-bottom-nav aw-bottom-nav" aria-label={t('admin.title')}>
        {mobileBottomNav.map(({ href, labelKey, Icon }) => {
          const active = isRouteActive(href)
          return (
            <Link key={href} to={href} aria-current={active ? 'page' : undefined} className={active ? 'is-active' : ''}>
              <span className="cw-nav-icon">
                <Icon size={20} strokeWidth={active ? 1.8 : 1.4} />
                {active && (
                  <motion.span
                    layoutId="admin-mobile-active"
                    className="cw-nav-indicator"
                    transition={{ duration: reduce ? 0 : 0.22 }}
                  />
                )}
              </span>
              <span>{t(labelKey)}</span>
            </Link>
          )
        })}
        <button
          type="button"
          className={sheet === 'menu' ? 'is-active' : ''}
          onClick={() => setSheet('menu')}
          aria-label={t('navigation.openMenu')}
        >
          <span className="cw-nav-icon">
            <Menu size={20} strokeWidth={1.5} />
          </span>
          <span>{t('navigation.openMenu')}</span>
        </button>
      </nav>

      <CustomerSheet open={sheet === 'menu'} onClose={() => setSheet(null)} title={t('admin.title')}>
        <div className="aw-mobile-menu-grid">
          {[...primaryAdminNav, { href: '/admin/settings', labelKey: 'admin.settings', Icon: Settings }].map(
            ({ href, labelKey, Icon }) => (
              <Link
                key={href}
                to={href}
                className={isRouteActive(href) ? 'is-active' : ''}
                onClick={() => setSheet(null)}
              >
                <Icon size={16} />
                <span>{t(labelKey)}</span>
              </Link>
            ),
          )}
        </div>
      </CustomerSheet>

      <CustomerSheet open={sheet === 'account'} onClose={() => setSheet(null)} title={t('admin.adminUser')}>
        <div className="cw-account-person">
          <span className="cw-avatar cw-avatar--large">{adminInitial}</span>
          <div>
            <strong>{adminName}</strong>
            <span dir="ltr">{adminEmail}</span>
          </div>
        </div>
        <div className="cw-account-links">
          <Link to="/admin/templates" onClick={() => setSheet(null)}>
            <LayoutGrid size={18} strokeWidth={1.45} />
            <span>{t('admin.templates')}</span>
          </Link>
          <Link to="/admin/customers" onClick={() => setSheet(null)}>
            <UsersRound size={18} strokeWidth={1.45} />
            <span>{t('admin.customers')}</span>
          </Link>
          <Link to="/admin/settings" onClick={() => setSheet(null)}>
            <Settings size={18} strokeWidth={1.45} />
            <span>{t('admin.settings')}</span>
          </Link>
          <div className="cw-language-row">
            <span>
              <Globe2 size={18} strokeWidth={1.45} />
              {t('common.language')}
            </span>
            <div className="cw-language-toggle">
              <button type="button" lang="ar" aria-pressed={language === 'ar'} onClick={() => setLanguage('ar')}>
                العربية
              </button>
              <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>
                English
              </button>
            </div>
          </div>
          <Link to="/" onClick={() => setSheet(null)}>
            <ExternalLink size={18} strokeWidth={1.45} />
            <span>{t('admin.viewSite')}</span>
          </Link>
          <button type="button" onClick={() => setSheet('logout')}>
            <LogOut size={18} strokeWidth={1.45} />
            <span>{tAuth('logout')}</span>
          </button>
        </div>
      </CustomerSheet>

      <CustomerSheet open={sheet === 'notifications'} onClose={() => setSheet(null)} title={t('admin.notifications')}>
        <div className="cw-notification-list">
          {showDemo && notifications.length > 0 ? (
            notifications.map((notification) => (
              <Link
                key={notification.id}
                to="/admin/orders"
                className={!notification.read ? 'is-unread' : ''}
                onClick={() => {
                  markNotificationRead(notification.id)
                  setSheet(null)
                }}
              >
                <Bell size={16} strokeWidth={1.4} />
                <span>
                  <strong>{notification.title[language]}</strong>
                  <time>{notification.createdAt}</time>
                </span>
                {!notification.read && <i className="cw-unread-dot" />}
              </Link>
            ))
          ) : (
            <EmptyState title={tAuth('empty')} />
          )}
        </div>
      </CustomerSheet>

      <CustomerSheet open={sheet === 'logout'} onClose={() => setSheet(null)} title={tAuth('logout')}>
        <p className="cw-note">
          {language === 'ar'
            ? 'سيتم تسجيل الخروج من جلسة الإدارة الحالية.'
            : 'This will sign you out of your current administrator session.'}
        </p>
        <button className="cw-button cw-button--gold" type="button" disabled={logout.isPending} onClick={handleSignOut}>
          {tAuth('logout')}
        </button>
      </CustomerSheet>
    </div>
  )
}
