import { timingSafeEqual } from 'node:crypto'
import { ApiError } from '../../errors/api-error'

export const PASSWORD_VERSION = 1
export const PASSWORD_MIN_ITERATIONS = 600_000
export interface PasswordProvider {
  hash(password: string): Promise<string>
  verify(password: string, encoded: string): Promise<boolean>
  needsUpgrade(encoded: string): boolean
}
const encoder = new TextEncoder()
const weak = new Set(['passwordpassword', 'password123456789', '123456789012345', '1234567890123456', '12345678901234567890', 'qwertyuiopasdfgh', 'qwertyuiop123456', 'iloveyouiloveyou', 'letmeinletmeinletmein', 'correct horse battery staple', 'this is my password', 'my very secure password'])
export function validatePassword(password: string) {
  const length = Array.from(password).length
  if (length < 15 || length > 1024 || encoder.encode(password).length > 4096) throw new ApiError('PASSWORD_POLICY', 'Use a passphrase containing 15–1024 characters.', 422)
  const normalized = password.normalize('NFKC').toLowerCase().trim()
  if (weak.has(normalized) || new Set(normalized.replace(/\s/g, '')).size < 4 || /^(.)\1+$/u.test(normalized) || /^(1234567890|0123456789|abcdefghijklmnopqrstuvwxyz|qwertyuiop|password|welcome|administrator|letmein|iloveyou|كلمةالمرور)+[\d\p{P}\p{S}]*$/u.test(normalized.replace(/\s/g, ''))) throw new ApiError('PASSWORD_WEAK', 'Choose a less common passphrase.', 422)
}
const hex = (bytes: Uint8Array) => [...bytes].map((value) => value.toString(16).padStart(2, '0')).join('')
function fromHex(value: string) { if (!/^(?:[a-f0-9]{2})+$/.test(value)) throw new Error('Invalid password encoding'); return Uint8Array.from(value.match(/../g)!, (part) => parseInt(part, 16)) }
function parse(encoded: string) {
  const [algorithm, version, cost, salt, hash] = encoded.split('$')
  const iterations = Number(cost)
  if (algorithm !== 'pbkdf2-sha256' || version !== 'v1' || !Number.isInteger(iterations) || iterations < PASSWORD_MIN_ITERATIONS || iterations > 10_000_000 || salt?.length !== 32 || hash?.length !== 64) throw new Error('Unsupported password encoding')
  return { iterations, salt: fromHex(salt), hash: fromHex(hash) }
}
async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256))
}
/** Platform PBKDF2, never a custom KDF. No cost reduction is permitted. */
export function createPasswordProvider(iterations = PASSWORD_MIN_ITERATIONS): PasswordProvider {
  if (!Number.isInteger(iterations) || iterations < PASSWORD_MIN_ITERATIONS || iterations > 10_000_000) throw new Error('Unsafe password configuration')
  return {
    async hash(password) { validatePassword(password); const salt = crypto.getRandomValues(new Uint8Array(16)); return `pbkdf2-sha256$v1$${iterations}$${hex(salt)}$${hex(await derive(password, salt, iterations))}` },
    async verify(password, encoded) { if (encoder.encode(password).length > 4096) return false; try { const parsed = parse(encoded); const actual = await derive(password, parsed.salt, parsed.iterations); return timingSafeEqual(actual, parsed.hash) } catch (error) { if (error instanceof Error && /Unsupported|Invalid password/.test(error.message)) return false; throw error } },
    needsUpgrade(encoded) { try { return parse(encoded).iterations < iterations } catch { return true } },
  }
}
export const passwordProvider = createPasswordProvider()
