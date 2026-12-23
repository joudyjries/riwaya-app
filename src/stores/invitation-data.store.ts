import { create } from 'zustand'
import { createId } from '@/lib/id'
import { createUnifiedSeed, migrateLegacyMock } from '@/features/invitations/mock/seed'
import { applyMockOperation, hasChanges } from '@/features/invitations/mock/operations'
import { tableNames, type MockChanges, type MockDatabase, type MockOperation } from '@/features/invitations/mock/domain'

const baseKey = 'riwaya-unified-mock-v2'
const opPrefix = 'riwaya-unified-mock-v2:op:'
let persistence: 'persistent' | 'unavailable' | 'quota' = 'persistent'
let preserveUnreadableSnapshot = false
function read(key: string): unknown { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as unknown : undefined } catch { persistence = 'unavailable'; return undefined } }
function validDatabase(value: unknown): value is MockDatabase { return Boolean(value && typeof value === 'object' && 'schemaVersion' in value && value.schemaVersion === 2 && 'versions' in value && value.versions && 'applied' in value && value.applied && tableNames.every((key) => key in value && typeof (value as Record<string, unknown>)[key] === 'object' && (value as Record<string, unknown>)[key] !== null)) }
function validOperation(value: unknown): value is MockOperation { return Boolean(value && typeof value === 'object' && 'id' in value && typeof value.id === 'string' && 'at' in value && typeof value.at === 'string' && 'changes' in value && value.changes && typeof value.changes === 'object') }
function persist(key: string, value: unknown) {
  if (preserveUnreadableSnapshot) return false
  try { localStorage.setItem(key, JSON.stringify(value)); persistence = 'persistent'; return true }
  catch (error) { persistence = error instanceof DOMException && error.name === 'QuotaExceededError' ? 'quota' : 'unavailable'; return false }
}
function load() {
  let raw: string | null = null, stored: unknown
  try { raw = localStorage.getItem(baseKey); if (raw) stored = JSON.parse(raw) as unknown } catch { persistence = 'unavailable' }
  let database: MockDatabase
  if (validDatabase(stored)) database = stored
  else {
    // Keep the exact original bytes, including malformed JSON, before replacing any snapshot.
    if (raw) { try { localStorage.setItem(`${baseKey}:backup:${Date.now()}`, raw) } catch { preserveUnreadableSnapshot = true; persistence = 'unavailable' } }
    database = migrateLegacyMock(createUnifiedSeed(), read)
    persist(baseKey, database)
  }
  try {
    const operations: MockOperation[] = []
    for (let index = 0; index < localStorage.length; index++) { const key = localStorage.key(index); if (key?.startsWith(opPrefix)) { const operation = read(key); if (validOperation(operation)) operations.push(operation) } }
    for (const operation of operations.sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))) database = applyMockOperation(database, operation)
  } catch { persistence = 'unavailable' }
  return database
}
interface InvitationDataState { data: MockDatabase; revision: number; persistence: 'persistent' | 'unavailable' | 'quota'; commit: (changes: MockChanges) => void; receive: (operation: MockOperation) => void }
let channel: BroadcastChannel | undefined
export const useInvitationDataStore = create<InvitationDataState>((set, get) => ({
  data: load(), revision: 0, persistence,
  commit: (changes) => {
    if (!hasChanges(changes)) return
    const operation: MockOperation = { id: createId('operation'), at: new Date().toISOString(), changes }
    persist(opPrefix + operation.id, operation)
    set({ data: applyMockOperation(get().data, operation), revision: get().revision + 1, persistence })
    try { channel?.postMessage(operation) } catch { /* storage events remain available */ }
  },
  receive: (operation) => { if (!validOperation(operation)) return; const previous = get().data; const next = applyMockOperation(previous, operation); if (next !== previous) set({ data: next, revision: get().revision + 1 }) },
}))
if (typeof window !== 'undefined') {
  const onStorage = (event: StorageEvent) => {
    if (!event.key?.startsWith(opPrefix) || !event.newValue) return
    try { const operation: unknown = JSON.parse(event.newValue); if (validOperation(operation)) useInvitationDataStore.getState().receive(operation) } catch { /* malformed external data is ignored */ }
  }
  window.addEventListener('storage', onStorage)
  try { channel = new BroadcastChannel('riwaya-invitation-data-v2'); channel.onmessage = (event: MessageEvent<unknown>) => { if (validOperation(event.data)) useInvitationDataStore.getState().receive(event.data) } } catch { /* storage fallback, including browsers without BroadcastChannel */ }
  if (import.meta.hot) import.meta.hot.dispose(() => { channel?.close(); window.removeEventListener('storage', onStorage) })
}

export function resetLocalDemo(confirmation: string) {
  if (!import.meta.env.DEV || confirmation !== 'RESET_LOCAL_DEMO') throw new Error('Reset is available only in development with explicit confirmation')
  const database = createUnifiedSeed()
  preserveUnreadableSnapshot = false
  try { const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter((key): key is string => Boolean(key?.startsWith(opPrefix))); for (const key of keys) localStorage.removeItem(key) } catch { persistence = 'unavailable' }
  persist(baseKey, database)
  useInvitationDataStore.setState((state) => ({ data: database, revision: state.revision + 1, persistence }))
}
