import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuthSynchronization, useCurrentUser, demoMode, isSignedOut, useDemoPreview } from './auth-hooks'
import { AuthLoadingScreen } from './auth-ui'
import { safeReturnPath } from './auth-schemas'

export function ProtectedRoute({ role, children }: { role: 'admin' | 'customer'; children: ReactNode }) {
  useAuthSynchronization()
  const query = useCurrentUser(), location = useLocation(), demo = useDemoPreview((state) => state.selected)
  if (query.isPending) return <AuthLoadingScreen />
  if (demoMode && demo && role === 'customer' && !query.data) return children
  if (query.isError && !isSignedOut(query.error)) return <AuthLoadingScreen error={query.error} retry={() => void query.refetch()} />
  if (isSignedOut(query.error) || !query.data) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (query.data.user.role !== role) return <Navigate to={safeReturnPath(null, query.data.user.role)} replace />
  return children
}
export function GuestOnlyRoute({ children }: { children: ReactNode }) {
  useAuthSynchronization()
  const query = useCurrentUser(), location = useLocation()
  if (query.isPending) return <AuthLoadingScreen />
  if (query.isError && !isSignedOut(query.error)) return <AuthLoadingScreen error={query.error} retry={() => void query.refetch()} />
  if (query.data && !isSignedOut(query.error)) return <Navigate to={safeReturnPath((location.state as { from?: string } | null)?.from, query.data.user.role)} replace />
  return children
}
