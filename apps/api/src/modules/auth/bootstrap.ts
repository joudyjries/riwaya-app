import type { D1DatabaseBinding } from '../../types/env'
import { createPasswordProvider } from './password'
import { normalizeIdentifier } from './schemas'
import { nowIso } from './tokens'

/** Local CLI/test helper only. Never imported by Worker routes. */
export async function bootstrapLocalAdmin(db: D1DatabaseBinding, displayName: string, email: string, password: string) {
  if (displayName.trim().length < 2) throw new Error('A full administrator name is required.')
  const identifier = normalizeIdentifier(email)
  if (!identifier.includes('@')) throw new Error('An administrator email is required.')
  const encoded = await createPasswordProvider().hash(password), id = crypto.randomUUID(), now = nowIso()
  const result = await db.prepare("INSERT INTO users(id,display_name,email,password_hash,role,status,created_at,updated_at) SELECT ?,?,?,?,'admin','active',?,? WHERE NOT EXISTS(SELECT 1 FROM users WHERE role='admin' AND status='active') AND NOT EXISTS(SELECT 1 FROM users WHERE email=? COLLATE NOCASE)").bind(id, displayName.trim(), identifier, encoded, now, now, identifier).run()
  if (result.meta?.changes !== 1) throw new Error('An active administrator or that email already exists. Existing credentials were preserved.')
  return { id, email: identifier }
}
