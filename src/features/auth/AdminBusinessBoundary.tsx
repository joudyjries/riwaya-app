import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useCurrentUser } from './auth-hooks'
export default function AdminBusinessBoundary({ children }: { children: ReactNode }) {
  const location = useLocation(), { t } = useTranslation('accountAuth'), user = useCurrentUser().data?.user
  if (location.pathname === '/admin/customers') return children
  if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_ADMIN_DEMO === 'true' && new URLSearchParams(location.search).get('demo') === '1') return <><p className="ra-alert">{t('demoNote')}</p>{children}</>
  return <section className="rounded-panel border border-divider bg-surface p-7"><p className="eyebrow">RIWAYA / {t('realAccount')}</p><h1 className="mt-4 font-display text-4xl text-heading">{user?.displayName}</h1><p className="mt-5 max-w-xl text-sm leading-8 text-muted">{t('modulePending')}</p><Link className="button button-gold mt-6" to="/admin/customers">{t('customers')}</Link></section>
}
