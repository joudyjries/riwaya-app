import axios from 'axios'

export interface ApiErrorPayload {
  code?: string
  message?: string
  details?: unknown
}

export class ApiClientError extends Error {
  readonly code: string
  readonly status?: number
  readonly details?: unknown

  constructor(message: string, options: { code?: string; status?: number; details?: unknown } = {}) {
    super(message)
    this.name = 'ApiClientError'
    this.code = options.code ?? 'API_REQUEST_FAILED'
    this.status = options.status
    this.details = options.details
  }
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 15_000,
})

apiClient.interceptors.request.use((config) => {
  config.headers.set('X-Client', 'riwaya-web')
  config.headers.set('X-Request-ID', globalThis.crypto?.randomUUID?.() ?? `web-${Date.now()}-${Math.random().toString(36).slice(2)}`)
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error)
    const payload = error.response?.data as { error?: ApiErrorPayload } | undefined
    const apiError = payload?.error
    return Promise.reject(new ApiClientError(apiError?.message ?? error.message, {
      code: apiError?.code,
      details: apiError?.details,
      status: error.response?.status,
    }))
  },
)
