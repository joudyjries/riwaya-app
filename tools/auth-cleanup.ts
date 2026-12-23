import path from 'node:path'
import { getPlatformProxy } from 'wrangler'
import type { D1DatabaseBinding } from '../apps/api/src/types/env'
if (process.argv.slice(2).length) throw new Error('Local-only maintenance accepts no arguments.')
const proxy = await getPlatformProxy<{ DB: D1DatabaseBinding }>({ configPath: path.resolve('apps/api/wrangler.jsonc'), persist: { path: path.resolve('apps/api/.wrangler/state/v3') } })
try {
  const cutoff = new Date(Date.now() - 7 * 86400000).toISOString(), db = proxy.env.DB
  const result = await db.batch([db.prepare('DELETE FROM sessions WHERE expires_at<? OR revoked_at<?').bind(cutoff, cutoff), db.prepare('DELETE FROM account_tokens WHERE expires_at<? OR consumed_at<? OR revoked_at<?').bind(cutoff, cutoff, cutoff), db.prepare('DELETE FROM auth_rate_limits WHERE window_start<?').bind(Math.floor(Date.now()/1000)-86400)])
  console.log(JSON.stringify({ localOnly: true, removedExpiredSecurityRecords: result.map((row) => row.meta?.changes ?? 0), accountDataPreserved: true }))
} finally { await proxy.dispose() }
