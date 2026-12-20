import type { D1DatabaseBinding } from '@/types/env'

export class D1Repository {
  constructor(private readonly database?: D1DatabaseBinding) {}

  async ping() {
    if (!this.database) return { ok: false, detail: 'D1 binding is not configured.' }
    const result = await this.database.prepare('SELECT 1 AS ok').first<{ ok: number }>()
    return { ok: result?.ok === 1, detail: result?.ok === 1 ? undefined : 'D1 returned an unexpected response.' }
  }
}
