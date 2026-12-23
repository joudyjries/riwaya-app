import { lazy, Suspense } from 'react'
import { ProtectedRoute } from './AuthGuards'
import { useCurrentUser } from './auth-hooks'
import RealCustomerWorkspace from './RealCustomerWorkspace'
import { AuthLoadingScreen } from './auth-ui'

const CustomerDemo = lazy(() => import('@/layouts/CustomerLayout').then((module) => ({ default: module.CustomerLayout })))
// Vite removes this branch and its fixture chunk entirely from production builds.
const AuthenticatedPreview = import.meta.env.DEV && import.meta.env.VITE_ENABLE_CUSTOMER_DEMO === 'true'
  ? lazy(() => import('./CustomerPreviewBoundary'))
  : null

export default function CustomerAccountLayout() {
  const query = useCurrentUser()
  return <ProtectedRoute role="customer"><Suspense fallback={<AuthLoadingScreen />}>
    {query.data && !query.isError
      ? AuthenticatedPreview ? <AuthenticatedPreview user={query.data.user} /> : <RealCustomerWorkspace user={query.data.user} />
      : <CustomerDemo />}
  </Suspense></ProtectedRoute>
}
