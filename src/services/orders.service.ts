import { getCsrfToken } from '@/features/auth/auth-api'
import { apiClient } from '@/services/api/client'
import type {
  AdminOrderPatchInput,
  AdminOrderRecord,
  AdminOrdersListResult,
  AdminOrderSortOption,
  OrderPaymentStatus,
  OrderWorkflowStatus,
  PublicOrderCreateInput,
  PublicOrderCreateResult,
} from '../../packages/shared/src/orders'

export interface AdminOrdersListQuery {
  search?: string
  status?: OrderWorkflowStatus | ''
  paymentStatus?: OrderPaymentStatus | ''
  occasion?: string
  sort?: AdminOrderSortOption
  page?: number
  pageSize?: number
}

export const publicOrdersApi = {
  async create(input: PublicOrderCreateInput): Promise<PublicOrderCreateResult> {
    const response = await apiClient.post<{ data: { order: PublicOrderCreateResult } }>('/orders', input)
    return response.data.data.order
  },
}

async function adminOrderGet<T>(path: string, params?: Record<string, string | number | undefined>, signal?: AbortSignal): Promise<T> {
  const response = await apiClient.get<{ data: T }>(path, {
    params,
    withCredentials: true,
    signal,
  })
  return response.data.data
}

async function adminOrderWrite<T>(path: string, method: 'patch' | 'delete', body: unknown = {}): Promise<T> {
  const response = await apiClient.request<{ data: T }>({
    url: path,
    method,
    data: body,
    withCredentials: true,
    headers: {
      'X-Riwaya-CSRF': getCsrfToken(),
    },
  })
  return response.data.data
}

export const adminOrdersApi = {
  list(query: AdminOrdersListQuery = {}, signal?: AbortSignal): Promise<AdminOrdersListResult> {
    return adminOrderGet<AdminOrdersListResult>(
      '/admin/orders',
      {
        search: query.search?.trim() || undefined,
        status: query.status || undefined,
        paymentStatus: query.paymentStatus || undefined,
        occasion: query.occasion || undefined,
        sort: query.sort || 'newest',
        page: query.page ?? 1,
        pageSize: query.pageSize ?? 25,
      },
      signal,
    )
  },

  async getById(id: string, signal?: AbortSignal): Promise<AdminOrderRecord> {
    const data = await adminOrderGet<{ order: AdminOrderRecord }>(`/admin/orders/${encodeURIComponent(id)}`, undefined, signal)
    return data.order
  },

  async update(id: string, patch: AdminOrderPatchInput): Promise<AdminOrderRecord> {
    const data = await adminOrderWrite<{ order: AdminOrderRecord }>(`/admin/orders/${encodeURIComponent(id)}`, 'patch', patch)
    return data.order
  },

  remove(id: string): Promise<{ deleted: true; id: string }> {
    return adminOrderWrite<{ deleted: true; id: string }>(`/admin/orders/${encodeURIComponent(id)}`, 'delete', {})
  },
}
