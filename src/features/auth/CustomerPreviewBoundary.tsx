import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { AuthUser } from '../../../packages/shared/src/auth'
import { CustomerLayout } from '@/layouts/CustomerLayout'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { useCustomerDashboardStore } from '@/stores/customer-dashboard.store'
import { createCustomerPreviewChanges, previewCustomerId, previewInvitationIds } from '@/features/customer/preview-fixtures'
import { ensureCustomerPreviewOrders } from '@/features/customer/preview-orders'
import { useLogout } from './auth-hooks'
import { AuthError } from './auth-ui'
import RealCustomerWorkspace from './RealCustomerWorkspace'
import { canPreviewCustomerDashboard, previewPreferenceKey } from './preview-policy'

export default function CustomerPreviewBoundary({ user }: { user: AuthUser }) {
  const allowed = canPreviewCustomerDashboard(user, { development: import.meta.env.DEV, enabled: import.meta.env.VITE_ENABLE_CUSTOMER_DEMO === 'true', hostname: location.hostname })
  return allowed ? <EligibleCustomerPreview key={user.id} user={user} /> : <RealCustomerWorkspace user={user} />
}

function EligibleCustomerPreview({ user }: { user: AuthUser }) {
  const navigate = useNavigate(), logout = useLogout(), key = previewPreferenceKey(user.id)
  const [enabled, setEnabled] = useState(() => {
    try { const db = useInvitationDataStore.getState().data; return sessionStorage.getItem(key) === '1' && !!db.customers[previewCustomerId] && previewInvitationIds.every(id => db.invitations[id]?.ownerCustomerId === previewCustomerId) && useCustomerDashboardStore.getState().demoCustomerId === previewCustomerId } catch { return false }
  })
  const [error, setError] = useState<unknown>()
  const toggle = () => {
    setError(undefined)
    try {
      if (!enabled) {
        const store = useInvitationDataStore.getState()
        store.commit(createCustomerPreviewChanges(store.data))
        ensureCustomerPreviewOrders()
        useCustomerDashboardStore.getState().switchCustomer(previewCustomerId)
        useCustomerDashboardStore.getState().selectInvitation(previewCustomerId, previewInvitationIds[0])
      }
      try { if (enabled) sessionStorage.removeItem(key); else sessionStorage.setItem(key, '1') } catch { /* The visible switch still works without preference persistence. */ }
      setEnabled(!enabled)
      void navigate('/dashboard')
    } catch (reason) { setError(reason) }
  }
  const controls = <section className="cw-preview-bar" aria-label="معاينة البيانات التجريبية"><div><span className="cw-preview-star" aria-hidden="true">✦</span><strong lang="ar">معاينة البيانات التجريبية</strong><p lang="ar">{enabled ? 'معاينة تطوير محلية · البيانات والتعديلات تجريبية ومحفوظة في هذا المتصفح فقط.' : 'اعرض لوحة المناسبات كاملة ببيانات خيالية منفصلة عن حسابك الحقيقي.'}</p></div><button className="cw-preview-switch" type="button" role="switch" aria-label="معاينة البيانات التجريبية" aria-checked={enabled} onClick={toggle}><span>{enabled ? 'إيقاف المعاينة' : 'تفعيل المعاينة'}</span><span className="cw-preview-track" aria-hidden="true"><span className="cw-preview-thumb" /></span></button><AuthError error={error || logout.error} /></section>
  return enabled ? <CustomerLayout previewControls={controls} onSignOut={() => logout.mutate(undefined, { onSuccess: () => { try { sessionStorage.removeItem(key) } catch { /* optional preference */ } void navigate('/login', { replace: true }) } })} signOutPending={logout.isPending} /> : <RealCustomerWorkspace user={user} previewControls={controls} />
}
