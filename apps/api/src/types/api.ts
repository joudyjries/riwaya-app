import type { ApiEnv } from './env'

export type AppContext = import('hono').Context<ApiEnv>

export interface ReadinessCheck {
  ok: boolean
  latencyMs: number
  detail?: string
}

export interface ReadinessReport {
  ready: boolean
  checks: {
    worker: ReadinessCheck
    d1: ReadinessCheck
    r2: ReadinessCheck
  }
}
