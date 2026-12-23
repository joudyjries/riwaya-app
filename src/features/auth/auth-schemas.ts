import { z } from 'zod'
export const loginFormSchema = z.object({ identifier: z.string().trim().min(1, 'required').max(254, 'invalid'), password: z.string().min(1, 'required').max(4096, 'invalid'), remember: z.boolean() })
export const passwordFormSchema = z.object({ password: z.string().refine((value) => Array.from(value).length >= 15 && Array.from(value).length <= 1024, 'passwordPolicy'), confirmation: z.string().min(1, 'required') }).refine((value) => value.password === value.confirmation, { path: ['confirmation'], message: 'passwordMatch' })
export function safeReturnPath(value: unknown, role: 'admin' | 'customer') {
  const fallback = role === 'admin' ? '/admin/dashboard' : '/dashboard', prefix = role === 'admin' ? '/admin' : '/dashboard'
  if (typeof value !== 'string' || (value.includes('\\') || Array.from(value).some((char) => char.charCodeAt(0) <= 32)) || !value.startsWith('/') || value.startsWith('//')) return fallback
  try { const url = new URL(value, 'https://riwaya.invalid'); if (url.origin !== 'https://riwaya.invalid' || !(url.pathname === prefix || url.pathname.startsWith(prefix + '/'))) return fallback; return url.pathname + url.search } catch { return fallback }
}
