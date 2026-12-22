import { LogOut, PanelLeft } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'

import type { NavItem } from '@/types/common'
import { BrandMark } from './brand-mark'

interface DashboardSidebarProps {
  items: NavItem[]
  admin?: boolean
}

export function DashboardSidebar({ items, admin = false }: DashboardSidebarProps) {
  const { t } = useTranslation()

  return (
    <aside className="dashboard-brand-rail hidden w-64 shrink-0 flex-col border-e border-brand-primary/10 bg-brand-dark px-5 py-6 lg:flex">
      <BrandMark light />
      <div className="mt-12 flex items-center gap-2 border-b border-ivory/10 pb-5 text-xs font-bold text-ivory/45">
        <PanelLeft aria-hidden="true" size={15} />
        {t(admin ? 'workspace.admin' : 'workspace.customer')}
      </div>
      <nav className="mt-5 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pe-1" aria-label={admin ? t('admin.overview') : t('dashboard.overview')}>
        {items.map((item) => (
          <NavLink
            key={item.href}
            to={item.href}
            end={item.href === '/dashboard' || item.href === '/admin'}
            className={({ isActive }) => `rounded-md px-3 py-3 text-sm font-semibold transition-colors ${isActive ? 'bg-brand-champagne text-brand-dark' : 'text-ivory/60 hover:bg-ivory/10 hover:text-ivory'}`}
          >
            {t(item.labelKey)}
          </NavLink>
        ))}
      </nav>
      <Link className="flex items-center gap-2 px-3 py-3 text-sm font-semibold text-ivory/50 transition-colors hover:text-brand-champagne" to="/login">
        <LogOut aria-hidden="true" size={16} />
        {t('navigation.login')}
      </Link>
    </aside>
  )
}
