import { useState, type FormEvent } from 'react'
import { Globe2, Menu, Search, UserRound } from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'

import { adminNavigation } from '@/config/site'
import { BrandMark, DashboardMobileNav, DashboardSidebar } from '@/components/shared'
import { Dropdown } from '@/components/ui'
import { AdminNotificationIcon } from '@/components/admin/admin-components'
import { useLocaleStore } from '@/stores/locale.store'
import { useCurrentUser, useLogout } from '@/features/auth/auth-hooks'
import AdminBusinessBoundary from '@/features/auth/AdminBusinessBoundary'
import { useAdminStore } from '@/stores/admin.store'

export function AdminLayout() {
  const { t } = useTranslation()
  const account = useCurrentUser(), logout = useLogout()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const language = useLocaleStore((state) => state.language)
  const setLanguage = useLocaleStore((state) => state.setLanguage)
  const showDemo = import.meta.env.DEV && import.meta.env.VITE_ENABLE_ADMIN_DEMO === 'true' && new URLSearchParams(location.search).get('demo') === '1'
  const unreadNotifications = useAdminStore((state) => state.notifications.filter((item) => !item.read).length)
  const markNotificationRead = useAdminStore((state) => state.markNotificationRead)
  const currentLabel = adminNavigation.find((item) => location.pathname === item.href || (item.href !== '/admin/dashboard' && location.pathname.startsWith(`${item.href}/`)))?.labelKey ?? 'admin.dashboard'

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (search.trim()) navigate(`/admin/templates?search=${encodeURIComponent(search.trim())}`)
  }

  return (
    <div className="flex min-h-screen bg-ivory text-brand-primary">
      <DashboardSidebar items={adminNavigation} admin />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/95 px-5 py-3 backdrop-blur-md sm:px-8">
          <div className="flex min-h-12 items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="lg:hidden"><BrandMark compact /></div>
              <div className="hidden text-sm font-bold text-brand-primary/60 lg:block">{t(currentLabel)}</div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <form className="hidden items-center rounded-full border border-line bg-ivory px-3 focus-within:border-brand-gold md:flex" onSubmit={handleSearch} role="search">
                <Search aria-hidden="true" className="text-brand-primary/45" size={16} />
                <input className="w-36 border-0 bg-transparent px-2 py-2 text-xs outline-none lg:w-52" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('admin.search')} aria-label={t('admin.search')} />
              </form>
              <Dropdown label={<AdminNotificationIcon count={showDemo ? unreadNotifications : 0} />}>
                <div className="min-w-60 px-3 py-2 text-xs font-bold text-brand-primary/55">{t('admin.notifications')}</div>
                {(showDemo ? useAdminStore.getState().notifications : []).map((notification) => <button key={notification.id} type="button" className="block w-full rounded-md px-3 py-2 text-start text-xs text-brand-dark hover:bg-brand-champagne/15" onClick={() => markNotificationRead(notification.id)}>{notification.title[language]}<span className="mt-1 block text-[0.65rem] text-brand-primary/45">{notification.createdAt}</span></button>)}
              </Dropdown>
              <button className="button button-ghost button-sm hidden sm:inline-flex" type="button" onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')} aria-label={t('common.language')}><Globe2 aria-hidden="true" size={15} />{language === 'ar' ? 'EN' : 'عربي'}</button>
              <Dropdown label={<><UserRound aria-hidden="true" size={16} /><span className="hidden sm:inline">{account.data?.user.displayName}</span></>}>
                <button className="block rounded-md px-3 py-2 text-xs font-semibold text-brand-dark" type="button" disabled={logout.isPending} onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/login', { replace: true }) })}>{t('accountAuth:logout')}</button><Link className="block rounded-md px-3 py-2 text-xs font-semibold text-brand-dark hover:bg-brand-champagne/15" to="/admin/settings">{t('admin.settings')}</Link>
                <Link className="block rounded-md px-3 py-2 text-xs font-semibold text-brand-dark hover:bg-brand-champagne/15" to="/">{t('admin.viewSite')}</Link>
              </Dropdown>
              <button className="icon-button lg:hidden" type="button" onClick={() => setMobileOpen(true)} aria-label={t('navigation.openMenu')}><Menu aria-hidden="true" size={20} /></button>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[0.68rem] text-brand-primary/45 md:hidden"><Search aria-hidden="true" size={13} /><span>{t('admin.searchHint')}</span></div>
        </header>
        <main className="min-h-[calc(100vh-4.75rem)] px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
          <AdminBusinessBoundary><Outlet /></AdminBusinessBoundary>
        </main>
      </div>
      <DashboardMobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} items={adminNavigation} title={t('admin.title')} />
    </div>
  )
}
