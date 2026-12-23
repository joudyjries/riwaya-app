import { createContext } from 'react'
import type { getCustomerWorkspace } from '@/services/customer-dashboard.gateway'

export interface CustomerWorkspaceContextValue {
  customerId: string
  invitationId?: string
  result?: Awaited<ReturnType<typeof getCustomerWorkspace>>
  loading: boolean
  error: boolean
  retry: () => void
  selectInvitation: (id: string) => void
  notify: (message: string) => void
}
export const CustomerWorkspaceContext = createContext<CustomerWorkspaceContextValue | null>(null)
