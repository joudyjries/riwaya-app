import { AdminLayout } from '@/layouts/AdminLayout'
import { ProtectedRoute } from './AuthGuards'
export default function AdminAccountLayout() { return <ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute> }
