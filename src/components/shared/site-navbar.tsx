import { useCallback, useState } from 'react'
import { Link, NavLink } from 'react-router'
import { Globe2, Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { publicNavigation } from '@/config/site'
import { cn } from '@/lib/cn'
import { useLocaleStore } from '@/stores/locale.store'
import { MobileNavigation } from './mobile-navigation'

export function SiteNavbar() {
  const { t } = useTranslation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const closeMobileMenu = useCallback(() => setMobileOpen(false), [])
  const language = useLocaleStore((state) => state.language)
  const setLanguage = useLocaleStore((state) => state.setLanguage)
  const toggleLanguage = () => setLanguage(language === 'ar' ? 'en' : 'ar')
  const languageLabel = language === 'ar' ? 'EN' : 'عربي'

  return (
    <header className="home-header sticky top-0 z-40 border-b">
      <div className="container-shell flex h-[4.75rem] items-center justify-between gap-5">
        <Link className="brand-mark home-identity" to="/" aria-label="رِواية | RIWAYA">
          <span className="home-crest" aria-hidden="true" />
          <span className="home-wordmark" aria-hidden="true" />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label={t('navigation.home')}>
          {publicNavigation.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) => cn(
                'relative py-2 text-sm font-semibold transition-colors after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-center after:scale-x-0 after:bg-brand-gold after:transition-transform hover:after:scale-x-100',
                isActive ? 'text-brand-champagne after:scale-x-100' : 'text-content hover:text-brand-champagne',
              )}
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <button className="button button-ghost button-sm" type="button" onClick={toggleLanguage}>
            <Globe2 aria-hidden="true" size={15} />
            {languageLabel}
          </button>
          <Link className="button button-outline button-sm" to="/login">
            {t('navigation.login')}
          </Link>
          <Link className="button button-gold button-sm" to="/create-invitation">
            {t('navigation.createInvitation')}
          </Link>
        </div>

        <button className="grid h-11 w-12 place-items-center rounded-full lg:hidden" type="button" onClick={() => setMobileOpen(true)} aria-expanded={mobileOpen} aria-controls={mobileOpen ? 'site-mobile-menu' : undefined} aria-haspopup="dialog" aria-label={t('navigation.openMenu')}>
          <Menu aria-hidden="true" size={24} strokeWidth={1.5} />
        </button>
      </div>
      <MobileNavigation open={mobileOpen} onClose={closeMobileMenu} items={publicNavigation} />
    </header>
  )
}
