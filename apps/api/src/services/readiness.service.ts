import { D1Repository } from '@/repositories/d1.repository'
import { R2Repository } from '@/repositories/r2.repository'
import type { ReadinessReport } from '@/types/api'
import type { EnvBindings } from '@/types/env'

async function timed(check: () => Promise<{ ok: boolean; detail?: string }>) {
  const startedAt = Date.now()
  try {
    const result = await check()
    return { ...result, latencyMs: Date.now() - startedAt }
  } catch (error) {
    return { ok: false, latencyMs: Date.now() - startedAt, detail: error instanceof Error ? error.message : 'Binding probe failed.' }
  }
}

export async function checkReadiness(env: EnvBindings): Promise<ReadinessReport> {
  const worker = { ok: true, latencyMs: 0 }
  const d1 = await timed(() => new D1Repository(env.DB).ping())
  const r2 = await timed(() => new R2Repository(env.MEDIA_BUCKET).ping())
  return { ready: worker.ok && d1.ok && r2.ok, checks: { worker, d1, r2 } }
}
