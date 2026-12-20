import { ArrowUpLeft } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'

export function MobileCta() {
  const { t } = useTranslation()
  const location = useLocation()
  const hidden = ['/create-invitation', '/login', '/register', '/templates/'].some((path) => location.pathname.startsWith(path))

  if (hidden) return null

  return (
    <div className="mobile-cta pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <Link className="button button-gold pointer-events-auto w-full shadow-lift" to="/create-invitation">
        {t('navigation.createInvitation')}
        <ArrowUpLeft aria-hidden="true" size={16} />
      </Link>
    </div>
  )
}
