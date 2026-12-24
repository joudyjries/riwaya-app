import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useCurrentUser } from './auth-hooks'
export default function AdminBusinessBoundary({ children }: { children: ReactNode }) {
  const location = useLocation(), { t } = useTranslation('accountAuth'), user = useCurrentUser().data?.user
  if (
    location.pathname === '/admin/customers' ||
    location.pathname === '/admin/templates' ||
    location.pathname === '/admin/orders' ||
    location.pathname === '/admin/categories'
  ) return children
  if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_ADMIN_DEMO === 'true' && new URLSearchParams(location.search).get('demo') === '1') return <><p className="ra-alert">{t('demoNote')}</p>{children}</>
  return (
    <section className="cw-panel">
      <p className="cw-eyebrow">RIWAYA / {t('realAccount')}</p>
      <h1 className="mt-2">{user?.displayName}</h1>
      <p className="cw-note mt-3 max-w-xl">{t('modulePending')}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link className="cw-button cw-button--gold" to="/admin/templates">{t('admin.templates', { ns: 'translation' })}</Link>
        <Link className="cw-button cw-button--outline" to="/admin/categories">{t('admin.categories', { ns: 'translation' })}</Link>
        <Link className="cw-button cw-button--outline" to="/admin/orders">{t('admin.orders', { ns: 'translation' })}</Link>
        <Link className="cw-button cw-button--outline" to="/admin/customers">{t('customers')}</Link>
      </div>
    </section>
  )
}
