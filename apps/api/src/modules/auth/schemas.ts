import { z } from 'zod'
import { parsePhoneNumberFromString } from 'libphonenumber-js/max'
import { ApiError } from '../../errors/api-error'

export function normalizeIdentifier(value: string) {
  const cleaned = value.normalize('NFKC').trim().replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (char) => String(char.charCodeAt(0) % 16))
  if (cleaned.includes('@')) { const result = z.string().email().max(254).safeParse(cleaned.toLowerCase()); if (result.success) return result.data; throw new ApiError('IDENTIFIER_INVALID', 'Enter a valid email address or phone number.', 422) }
  const phone = parsePhoneNumberFromString(cleaned.replace(/^00/, '+'), 'SY')
  if (!phone?.isValid()) throw new ApiError('IDENTIFIER_INVALID', 'Enter a valid email address or phone number.', 422)
  return phone.number
}
const password = z.string().min(1).max(4096)
const token = z.string().regex(/^[a-f0-9]{64}$/)
export const loginSchema = z.object({ identifier: z.string().trim().min(1).max(254), password, remember: z.boolean().default(false) }).strict()
export const reauthSchema = z.object({ password }).strict()
export const tokenPasswordSchema = z.object({ token, password }).strict()
export const recoverySchema = z.object({ identifier: z.string().trim().min(1).max(254) }).strict()
export const changePasswordSchema = z.object({ currentPassword: password, password }).strict()
export const customerSchema = z.object({ displayName: z.string().trim().min(2).max(160), email: z.string().trim().max(254).optional().default(''), phone: z.string().trim().max(40).optional().default(''), language: z.enum(['ar', 'en']).default('ar'), city: z.string().trim().max(140).default(''), internalNotes: z.string().max(4000).default('') }).strict().refine((value) => Boolean(value.email || value.phone), { message: 'A login identifier is required.' })
export const resetLinkSchema = z.object({ verificationNote: z.string().trim().min(10).max(1000), verifiedChannel: z.enum(['email', 'phone']), verifiedContact: z.string().trim().min(1).max(254), recoveryRequestId: z.string().max(100).optional() }).strict()
export const statusSchema = z.object({ reason: z.string().trim().min(3).max(500) }).strict()
export async function readJson<S extends z.ZodTypeAny>(request: Request, schema: S): Promise<z.output<S>> {
  let value: unknown
  try { const text = await request.text(); if (new TextEncoder().encode(text).length > 32_768) throw new Error('size'); value = JSON.parse(text) } catch { throw new ApiError('VALIDATION_ERROR', 'A valid JSON request is required.', 422) }
  const result = schema.safeParse(value)
  if (!result.success) throw new ApiError('VALIDATION_ERROR', 'Please check the request fields.', 422)
  return result.data
}
