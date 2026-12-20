import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'

import type { NavItem } from '@/types/common'
import { Drawer } from '@/components/ui'

interface DashboardMobileNavProps {
  open: boolean
  onClose: () => void
  items: NavItem[]
  title: string
}

export function DashboardMobileNav({ open, onClose, items, title }: DashboardMobileNavProps) {
  const { t } = useTranslation()

  return (
    <Drawer open={open} onClose={onClose} title={title}>
      <nav className="flex flex-col gap-1" aria-label={title}>
        {items.map((item) => (
          <NavLink
            key={item.href}
            to={item.href}
            end={item.href === '/dashboard' || item.href === '/admin'}
            onClick={onClose}
            className={({ isActive }) => `rounded-md px-4 py-3 text-sm font-bold transition-colors ${isActive ? 'bg-brand-champagne text-brand-dark' : 'text-brand-primary/65 hover:bg-brand-champagne/15 hover:text-brand-primary'}`}
          >
            {t(item.labelKey)}
          </NavLink>
        ))}
      </nav>
    </Drawer>
  )
}
