import { timingSafeEqual } from 'node:crypto'
export const nowIso = () => new Date().toISOString()
export const addSeconds = (at: string, seconds: number) => new Date(Date.parse(at) + seconds * 1000).toISOString()
export const randomToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (value) => value.toString(16).padStart(2, '0')).join('')
export async function tokenHash(token: string) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), (value) => value.toString(16).padStart(2, '0')).join('') }
export const safeEqual = (left: string, right: string) => { const encoder = new TextEncoder(), a = encoder.encode(left), b = encoder.encode(right); return a.length === b.length && timingSafeEqual(a, b) }
export async function sessionCsrf(rawSession: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(rawSession), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('RIWAYA-CSRF-v1'))), (value) => value.toString(16).padStart(2, '0')).join('')
}
