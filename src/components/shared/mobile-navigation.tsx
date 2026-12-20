import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink } from 'react-router'
import { ArrowUpLeft, Feather, Globe2, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useTranslation } from 'react-i18next'

import type { NavItem } from '@/types/common'
import { useLocaleStore } from '@/stores/locale.store'
import './mobile-navigation.css'

interface MobileNavigationProps {
  open: boolean
  onClose: () => void
  items: NavItem[]
}

function MobileMenuPanel({ onClose, items }: Omit<MobileNavigationProps, 'open'>) {
  const { t } = useTranslation()
  const language = useLocaleStore((state) => state.language)
  const setLanguage = useLocaleStore((state) => state.setLanguage)
  const reduced = useReducedMotion()
  const panel = useRef<HTMLElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const direction = language === 'ar' ? 'rtl' : 'ltr'
  const entryX = direction === 'rtl' ? '100%' : '-100%'

  useEffect(() => {
    const origin = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const root = document.getElementById('root')
    const previousInert = root?.inert ?? false
    const htmlOverflow = document.documentElement.style.overflow
    const bodyOverflow = document.body.style.overflow

    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    if (root) root.inert = true
    closeButton.current?.focus({ preventScroll: true })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
      if (event.key !== 'Tab') return
      const targets = Array.from(panel.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [])
        .filter((element) => element.getClientRects().length > 0)
      const first = targets[0]
      const last = targets[targets.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || !panel.current?.contains(active))) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && (active === last || !panel.current?.contains(active))) {
        event.preventDefault()
        first?.focus()
      }
    }
    const handleResize = () => {
      if (window.matchMedia('(min-width: 64rem)').matches) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleResize)
      if (root) root.inert = previousInert
      document.documentElement.style.overflow = htmlOverflow
      document.body.style.overflow = bodyOverflow
      if (origin?.isConnected) origin.focus({ preventScroll: true })
    }
  }, [onClose])

  return (
    <motion.div className="mobile-menu-backdrop" dir={direction} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.25 }} onClick={onClose}>
      <motion.aside
        className="mobile-menu-panel"
        id="site-mobile-menu"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={t('navigation.openMenu')}
        initial={reduced ? false : { x: entryX }}
        animate={{ x: 0 }}
        exit={{ x: reduced ? 0 : entryX }}
        transition={{ duration: reduced ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mobile-menu-header">
          <Link className="brand-mark home-identity menu-identity" to="/" aria-label="رِواية | RIWAYA" onClick={onClose}>
            <span className="home-crest" aria-hidden="true" />
            <span className="home-wordmark" aria-hidden="true" />
          </Link>
          <button className="mobile-menu-close" ref={closeButton} type="button" onClick={onClose} aria-label={t('navigation.closeMenu')}>
            <X aria-hidden="true" size={19} strokeWidth={1.4} />
          </button>
        </div>

        <div className="mobile-menu-scroll">
          <div className="mobile-menu-language">
            <span><Globe2 aria-hidden="true" size={15} strokeWidth={1.4} />{t('common.language')}</span>
            <div className="menu-languages" role="group" aria-label={t('common.language')} dir="rtl">
              {(['ar', 'en'] as const).map((locale) => (
                <button type="button" key={locale} lang={locale} aria-pressed={language === locale} onClick={() => {
                  setLanguage(locale)
                  onClose()
                }}>{t(locale === 'ar' ? 'common.arabic' : 'common.english')}</button>
              ))}
            </div>
          </div>

          <nav className="mobile-menu-links" aria-label={t('navigation.openMenu')}>
            {items.map((item, index) => (
              <motion.div key={item.href} initial={reduced ? false : { opacity: 0, x: direction === 'rtl' ? 12 : -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.08 + index * 0.045 }}>
                <NavLink to={item.href} onClick={onClose} className={({ isActive }) => 'mobile-menu-link' + (isActive ? ' is-active' : '')}>
                  <span>{t(item.labelKey)}</span>
                  <ArrowUpLeft aria-hidden="true" size={18} strokeWidth={1.3} />
                </NavLink>
              </motion.div>
            ))}
          </nav>
        </div>

        <div className="mobile-menu-footer">
          <Link className="button button-gold mobile-menu-cta" to="/create-invitation" onClick={onClose}>
            <Feather aria-hidden="true" size={17} strokeWidth={1.4} />
            {t('navigation.createInvitation')}
          </Link>
        </div>
      </motion.aside>
    </motion.div>
  )
}

export function MobileNavigation({ open, onClose, items }: MobileNavigationProps) {
  return createPortal(
    <AnimatePresence>{open && <MobileMenuPanel key="mobile-menu" onClose={onClose} items={items} />}</AnimatePresence>,
    document.body,
  )
}
