import path from 'node:path'
import { readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { getPlatformProxy } from 'wrangler'
import type { D1DatabaseBinding } from '../apps/api/src/types/env'
const proxy = await getPlatformProxy<{ DB: D1DatabaseBinding }>({ configPath: path.resolve('apps/api/wrangler.jsonc'), persist: { path: path.resolve('apps/api/.wrangler/state/v3') } })
try {
  const db = proxy.env.DB
  const tables = (await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all<{ name: string }>()).results.map((row) => row.name)
  const expected = ['users', 'customers', 'sessions', 'account_tokens', 'recovery_requests', 'auth_rate_limits', 'invitations']
  if (expected.some((table) => !tables.includes(table))) throw new Error('Apply the local account migration first.')
  const foreignKeys = (await db.prepare('PRAGMA foreign_key_check').all()).results
  // D1 intentionally disallows integrity_check through its query API. Inspect only local files, read-only.
  const directory = path.resolve('apps/api/.wrangler/state/v3/d1/miniflare-D1DatabaseObject')
  let integrity = ''
  for (const file of readdirSync(directory).filter((name) => name.endsWith('.sqlite') && name !== 'metadata.sqlite')) {
    const connection = new DatabaseSync(path.join(directory, file), { readOnly: true })
    try { if (connection.prepare("SELECT name FROM sqlite_master WHERE name='account_tokens'").get()) integrity = String(connection.prepare('PRAGMA integrity_check').get()?.integrity_check) } finally { connection.close() }
  }
  if (foreignKeys.length || integrity !== 'ok') throw new Error('Local database integrity validation failed.')
  console.log(JSON.stringify({ location: 'local D1 only', tables: expected, integrity, foreignKeyViolations: foreignKeys.length, migrations: (await db.prepare('SELECT name FROM d1_migrations ORDER BY id').all()).results }))
} finally { await proxy.dispose() }
