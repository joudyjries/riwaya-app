import type { R2BucketBinding } from '@/types/env'

export class R2Repository {
  constructor(private readonly bucket?: R2BucketBinding) {}

  async ping() {
    if (!this.bucket) return { ok: false, detail: 'R2 binding is not configured.' }
    await this.bucket.head('__riwaya_foundation_probe__')
    return { ok: true }
  }
}
