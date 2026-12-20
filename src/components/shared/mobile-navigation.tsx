import { Link, NavLink } from 'react-router'
import { ArrowUpLeft, Globe2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { NavItem } from '@/types/common'
import { useLocaleStore } from '@/stores/locale.store'
import { BrandMark } from './brand-mark'

interface MobileNavigationProps {
  open: boolean
  onClose: () => void
  items: NavItem[]
}

export function MobileNavigation({ open, onClose, items }: MobileNavigationProps) {
  const { t } = useTranslation()
  const language = useLocaleStore((state) => state.language)
  const setLanguage = useLocaleStore((state) => state.setLanguage)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 bg-brand-dark/60 backdrop-blur-sm lg:hidden" role="presentation" onClick={onClose}>
      <aside className="absolute inset-y-0 start-0 flex w-[min(88vw,26rem)] flex-col overflow-y-auto border-e border-divider bg-canvas p-5 text-content shadow-lift sm:p-6" role="dialog" aria-label={t('navigation.openMenu')} onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <BrandMark light />
          <button className="icon-button" type="button" onClick={onClose} aria-label={t('navigation.closeMenu')}>
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <div className="my-6 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm">
            <Globe2 aria-hidden="true" size={17} />
            {t('common.language')}
          </span>
          <div className="menu-languages" role="group" aria-label={t('common.language')} dir="rtl">
            {(['ar', 'en'] as const).map((locale) => (
              <button
                type="button"
                key={locale}
                lang={locale}
                aria-pressed={language === locale}
                onClick={() => {
                  setLanguage(locale)
                  onClose()
                }}
              >
                {t(locale === 'ar' ? 'common.arabic' : 'common.english')}
              </button>
            ))}
          </div>
        </div>

        <nav className="flex flex-1 flex-col" aria-label={t('navigation.openMenu')}>
          {items.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              onClick={onClose}
              className={({ isActive }) => `flex items-center justify-between border-b border-divider py-3.5 font-display text-2xl ${isActive ? 'text-brand-gold' : 'text-heading'}`}
            >
              {t(item.labelKey)}
              <ArrowUpLeft aria-hidden="true" size={18} />
            </NavLink>
          ))}
        </nav>

        <Link className="button button-primary mt-5 w-full shrink-0" to="/create-invitation" onClick={onClose}>
          {t('navigation.createInvitation')}
        </Link>
      </aside>
    </div>
  )
}
