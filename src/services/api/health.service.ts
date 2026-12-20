import { apiClient } from '@/services/api/client'

export interface ApiHealth {
  status: 'ok'
  service: string
  environment: string
}

export interface ApiVersion {
  service: string
  version: string
  apiVersion: string
  basePath: string
}

export interface ApiReadinessCheck {
  ok: boolean
  latencyMs: number
  detail?: string
}

export interface ApiReadiness {
  ready: boolean
  checks: {
    worker: ApiReadinessCheck
    d1: ApiReadinessCheck
    r2: ApiReadinessCheck
  }
}

interface ApiSuccess<T> {
  success: true
  data: T
  meta: { requestId: string; apiVersion: string }
}

export async function getApiHealth() {
  const response = await apiClient.get<ApiSuccess<ApiHealth>>('/health')
  return response.data.data
}

export async function getApiVersion() {
  const response = await apiClient.get<ApiSuccess<ApiVersion>>('/version')
  return response.data.data
}

export async function getApiReadiness() {
  const response = await apiClient.get<ApiSuccess<ApiReadiness>>('/ready')
  return response.data.data
}
