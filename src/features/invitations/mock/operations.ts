import { tableNames, type MockChanges, type MockDatabase, type MockOperation } from './domain.ts'

/** Deterministic last-write ordering per record; distinct concurrent records never overwrite each other. */
export function applyMockOperation(database: MockDatabase, operation: MockOperation): MockDatabase {
  if (database.applied[operation.id]) return database
  const next = { ...database, versions: { ...database.versions }, applied: { ...database.applied, [operation.id]: true as const } }
  const version = `${operation.at}:${operation.id}`
  for (const table of tableNames) {
    const rows = operation.changes[table]
    if (!rows) continue
    const copy: Record<string, unknown> = { ...next[table] }
    for (const [id, record] of Object.entries(rows)) {
      const key = `${table}:${id}`
      if (next.versions[key] && next.versions[key] > version) continue
      copy[id] = record
      next.versions[key] = version
    }
    Object.assign(next, { [table]: copy })
  }
  return next
}
export function hasChanges(changes: MockChanges) { return Object.values(changes).some((rows) => rows && Object.keys(rows).length > 0) }
