import { Bell, Globe2, Menu, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'

import { dashboardNavigation } from '@/config/site'
import { BrandMark, DashboardMobileNav, DashboardSidebar } from '@/components/shared'
import { CustomerMobileBottomNav } from '@/components/customer/customer-components'
import { Dropdown } from '@/components/ui'
import { useCustomerStore } from '@/stores/customer.store'
import { useLocaleStore } from '@/stores/locale.store'
import { getLocalizedValue } from '@/lib/localized'

export function CustomerLayout() {
  const { t, i18n } = useTranslation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const language = useLocaleStore((state) => state.language)
  const setLanguage = useLocaleStore((state) => state.setLanguage)
  const profile = useCustomerStore((state) => state.profile)
  const notifications = useCustomerStore((state) => state.notifications)
  const markNotificationRead = useCustomerStore((state) => state.markNotificationRead)
  const location = useLocation()
  const currentLabel = dashboardNavigation.find((item) => location.pathname === item.href || (item.href !== '/dashboard' && location.pathname.startsWith(`${item.href}/`)))?.labelKey ?? 'dashboard.overview'
  const unread = notifications.filter((item) => !item.isRead).length

  return <div className="flex min-h-screen bg-ivory text-brand-primary"><DashboardSidebar items={dashboardNavigation} /><div className="min-w-0 flex-1"><header className="sticky top-0 z-30 border-b border-line bg-paper/95 px-5 py-3 backdrop-blur-md sm:px-8"><div className="flex min-h-12 items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="lg:hidden"><BrandMark compact /></div><div className="hidden text-sm font-bold text-brand-primary/60 lg:block">{t(currentLabel)}</div></div><div className="flex items-center gap-1.5 sm:gap-2"><Link className="button button-gold button-sm hidden md:inline-flex" to="/create-invitation">{t('dashboard.createNew')}</Link><Dropdown label={<span className="relative inline-flex"><Bell aria-hidden="true" size={18} />{unread > 0 && <span className="absolute -end-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-brand-gold text-[0.55rem] font-bold text-brand-dark">{unread}</span>}</span>}><div className="min-w-64 px-3 py-2 text-xs font-bold text-brand-primary/55">{t('dashboard.notifications')}</div>{notifications.map((notification) => <Link key={notification.id} to={notification.href} onClick={() => markNotificationRead(notification.id)} className="block rounded-md px-3 py-2 text-start hover:bg-brand-champagne/15"><span className="block text-xs font-bold text-brand-dark">{getLocalizedValue(notification.title, i18n.language)}</span><span className="mt-1 block text-xs text-brand-primary/55">{getLocalizedValue(notification.description, i18n.language)}</span><span className="mt-1 block text-[0.65rem] text-brand-primary/40">{notification.createdAt.replace('T', ' ').replace('Z', '')}</span></Link>)}</Dropdown><button className="button button-ghost button-sm hidden sm:inline-flex" type="button" onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')} aria-label={t('common.language')}><Globe2 aria-hidden="true" size={15} />{language === 'ar' ? 'EN' : 'عربي'}</button><Dropdown label={<><UserRound aria-hidden="true" size={16} /><span className="hidden sm:inline">{getLocalizedValue(profile.name, i18n.language)}</span></>}><Link className="block rounded-md px-3 py-2 text-xs font-semibold text-brand-dark hover:bg-brand-champagne/15" to="/dashboard/profile">{t('dashboard.profile')}</Link><Link className="block rounded-md px-3 py-2 text-xs font-semibold text-brand-dark hover:bg-brand-champagne/15" to="/">{t('dashboard.viewSite')}</Link></Dropdown><button className="icon-button lg:hidden" type="button" onClick={() => setMobileOpen(true)} aria-label={t('navigation.openMenu')}><Menu aria-hidden="true" size={20} /></button></div></div><div className="mt-2 text-xs text-brand-primary/45 md:hidden">{t('dashboard.quickActionsHint')}</div></header><main className="min-h-[calc(100vh-4.75rem)] px-5 py-8 pb-28 sm:px-8 lg:px-12 lg:py-12 lg:pb-12"><Outlet /></main></div><DashboardMobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} items={dashboardNavigation} title={t('dashboard.mobileNavigation')} /><CustomerMobileBottomNav /></div>
}
