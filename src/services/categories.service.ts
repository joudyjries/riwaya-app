import { getCsrfToken } from '@/features/auth/auth-api'
import { apiClient } from '@/services/api/client'
import type {
  AdminCategoriesListResult,
  AdminCategoryCreateInput,
  AdminCategoryPatchInput,
  AdminCategoryRecord,
  AdminCategorySortOption,
  PublicCategoriesListResult,
} from '../../packages/shared/src/categories'

export interface AdminCategoriesListQuery {
  search?: string
  visible?: 'true' | 'false' | ''
  sort?: AdminCategorySortOption
}

export const publicCategoriesApi = {
  async list(signal?: AbortSignal): Promise<PublicCategoriesListResult> {
    const response = await apiClient.get<{ data: PublicCategoriesListResult }>('/categories', { signal })
    return response.data.data
  },
}

async function adminCategoryGet<T>(path: string, params?: Record<string, string | undefined>, signal?: AbortSignal): Promise<T> {
  const response = await apiClient.get<{ data: T }>(path, {
    params,
    withCredentials: true,
    signal,
  })
  return response.data.data
}

async function adminCategoryWrite<T>(path: string, method: 'post' | 'patch' | 'delete', body: unknown = {}): Promise<T> {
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

export const adminCategoriesApi = {
  list(query: AdminCategoriesListQuery = {}, signal?: AbortSignal): Promise<AdminCategoriesListResult> {
    return adminCategoryGet<AdminCategoriesListResult>(
      '/admin/categories',
      {
        search: query.search?.trim() || undefined,
        visible: query.visible || undefined,
        sort: query.sort || 'sort_order',
      },
      signal,
    )
  },

  async create(input: AdminCategoryCreateInput): Promise<AdminCategoryRecord> {
    const data = await adminCategoryWrite<{ category: AdminCategoryRecord }>('/admin/categories', 'post', input)
    return data.category
  },

  async update(id: string, patch: AdminCategoryPatchInput): Promise<AdminCategoryRecord> {
    const data = await adminCategoryWrite<{ category: AdminCategoryRecord }>(`/admin/categories/${encodeURIComponent(id)}`, 'patch', patch)
    return data.category
  },

  remove(id: string): Promise<{ deleted: true; id: string }> {
    return adminCategoryWrite<{ deleted: true; id: string }>(`/admin/categories/${encodeURIComponent(id)}`, 'delete', {})
  },
}
