import { getCsrfToken } from '@/features/auth/auth-api'
import { apiClient, ApiClientError, type ApiErrorPayload } from '@/services/api/client'
import type {
  AdminTemplateBulkImportResult,
  AdminTemplateBulkPublishResult,
  AdminTemplateCreateInput,
  AdminTemplatePatchInput,
  AdminTemplateRecord,
  AdminTemplatesListResult,
  AdminTemplateSortOption,
  AdminTemplateUploadResult,
  TemplateReadinessStatus,
} from '../../packages/shared/src/templates'

export interface AdminTemplatesListQuery {
  search?: string
  category?: string
  status?: TemplateReadinessStatus | ''
  published?: 'true' | 'false' | ''
  featured?: 'true' | 'false' | ''
  sort?: AdminTemplateSortOption
  page?: number
  pageSize?: number
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1').replace(/\/$/, '')

async function adminGet<T>(path: string, params?: Record<string, string | number | undefined>, signal?: AbortSignal): Promise<T> {
  const response = await apiClient.get<{ data: T }>(path, {
    params,
    withCredentials: true,
    signal,
  })
  return response.data.data
}

async function adminWrite<T>(path: string, method: 'post' | 'patch' | 'delete', body: unknown = {}): Promise<T> {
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

export const adminTemplatesApi = {
  list(query: AdminTemplatesListQuery = {}, signal?: AbortSignal): Promise<AdminTemplatesListResult> {
    return adminGet<AdminTemplatesListResult>(
      '/admin/templates',
      {
        search: query.search?.trim() || undefined,
        category: query.category || undefined,
        status: query.status || undefined,
        published: query.published || undefined,
        featured: query.featured || undefined,
        sort: query.sort || 'sort_order',
        page: query.page ?? 1,
        pageSize: query.pageSize ?? 50,
      },
      signal,
    )
  },

  async getById(id: string, signal?: AbortSignal): Promise<AdminTemplateRecord> {
    const data = await adminGet<{ template: AdminTemplateRecord }>(`/admin/templates/${encodeURIComponent(id)}`, undefined, signal)
    return data.template
  },

  async create(input: AdminTemplateCreateInput): Promise<AdminTemplateRecord> {
    const data = await adminWrite<{ template: AdminTemplateRecord }>('/admin/templates', 'post', input)
    return data.template
  },

  async update(id: string, patch: AdminTemplatePatchInput): Promise<AdminTemplateRecord> {
    const data = await adminWrite<{ template: AdminTemplateRecord }>(`/admin/templates/${encodeURIComponent(id)}`, 'patch', patch)
    return data.template
  },

  remove(id: string): Promise<{ deleted: true; id: string }> {
    return adminWrite<{ deleted: true; id: string }>(`/admin/templates/${encodeURIComponent(id)}`, 'delete', {})
  },

  bulkImport(items: Array<Record<string, unknown>>, skipExisting = true): Promise<AdminTemplateBulkImportResult> {
    return adminWrite<AdminTemplateBulkImportResult>('/admin/templates/bulk-import', 'post', { items, skipExisting })
  },

  bulkPublish(ids: string[], isPublished: boolean): Promise<AdminTemplateBulkPublishResult> {
    return adminWrite<AdminTemplateBulkPublishResult>('/admin/templates/bulk-publish', 'post', { ids, isPublished })
  },

  async uploadImage(file: File): Promise<AdminTemplateUploadResult> {
    const formData = new FormData()
    formData.append('file', file)
    const requestId = globalThis.crypto?.randomUUID?.() ?? `web-${Date.now()}-${Math.random().toString(36).slice(2)}`
    const response = await fetch(`${apiBaseUrl}/admin/templates/upload-image`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-Client': 'riwaya-web',
        'X-Request-ID': requestId,
        'X-Riwaya-CSRF': getCsrfToken(),
      },
      body: formData,
    })
    const payload = await response.json().catch(() => null) as { success?: boolean; data?: AdminTemplateUploadResult; error?: ApiErrorPayload } | null
    if (!response.ok || !payload?.success || !payload.data) {
      throw new ApiClientError(payload?.error?.message ?? 'Image upload failed.', {
        code: payload?.error?.code ?? 'UPLOAD_FAILED',
        details: payload?.error?.details,
        status: response.status,
      })
    }
    return payload.data
  },
}
