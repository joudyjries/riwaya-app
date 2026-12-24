import { z } from 'zod'
import type { AdminTemplateSortOption, TemplateReadinessStatus } from '../../../../packages/shared/src/templates'
import { ApiError } from '../../errors/api-error'

export const MAX_TEMPLATE_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_BULK_IMPORT_BYTES = 512 * 1024
const MAX_STANDARD_JSON_BYTES = 32 * 1024

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const idPattern = /^[a-zA-Z0-9_-]{2,100}$/
const currencyPattern = /^[A-Z]{3,8}$/
const mediaFilenamePattern = /^[a-f0-9-]{36}\.(jpg|png|webp)$/

const allowedMimeToExtension = new Map<string, 'jpg' | 'png' | 'webp'>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])

function hasUnsafePathChars(value: string): boolean {
  if (value.includes('..') || value.includes('\\')) return true
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)
    if (code <= 32 || code === 127) return true
  }
  return false
}

export function normalizeSafeUrlOrPath(raw: unknown, field: 'previewImage' | 'demoUrl'): string | null {
  if (raw === undefined || raw === null) return null
  if (typeof raw !== 'string') throw new ApiError('VALIDATION_ERROR', `Invalid ${field} value.`, 422)
  const value = raw.trim()
  if (!value) return null
  if (value.length > 500) throw new ApiError('VALIDATION_ERROR', `${field} exceeds maximum length.`, 422)
  if (/^data:/i.test(value)) {
    throw new ApiError(
      field === 'previewImage' ? 'BASE64_NOT_ALLOWED' : 'VALIDATION_ERROR',
      field === 'previewImage' ? 'Base64 images cannot be stored in D1. Upload an image file or provide a valid path or URL.' : 'Invalid demo URL.',
      422,
    )
  }
  if (hasUnsafePathChars(value)) {
    throw new ApiError('VALIDATION_ERROR', `Invalid characters in ${field}.`, 422)
  }
  if (value.startsWith('/')) {
    if (value.startsWith('//')) throw new ApiError('VALIDATION_ERROR', `Protocol-relative ${field} is not allowed.`, 422)
    return value
  }
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    throw new ApiError('VALIDATION_ERROR', `${field} must be a relative path starting with / or a valid HTTP(S) URL.`, 422)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ApiError('VALIDATION_ERROR', `${field} must use http or https.`, 422)
  }
  return parsed.href
}

export function assertHasPreviewOrDemo(previewImage: string | null, demoUrl: string | null) {
  if (!previewImage && !demoUrl) {
    throw new ApiError('MEDIA_OR_DEMO_REQUIRED', 'At least a preview image or a demo URL is required.', 422)
  }
}

export function normalizePrice(raw: number | null | undefined): number | null {
  if (raw === undefined || raw === null) return null
  return Math.round(raw * 100) / 100
}

const optionalNullableString = z.union([z.string().max(500), z.null()]).optional()
const optionalNullablePrice = z.union([z.number().finite().min(0).max(1_000_000_000), z.null()]).optional()
const statusSchema = z.enum(['ready', 'coming_soon'])
const sortSchema = z.enum(['sort_order', 'newest', 'updated', 'price_asc', 'price_desc', 'name'])

export const templateCreateSchema = z.object({
  id: z.string().trim().regex(idPattern).optional(),
  nameAr: z.string().trim().min(1).max(160),
  nameEn: z.string().trim().min(1).max(160),
  slug: z.string().trim().toLowerCase().min(2).max(120).regex(slugPattern),
  categoryId: z.string().trim().min(1).max(64),
  descriptionAr: z.string().trim().max(2000).default(''),
  descriptionEn: z.string().trim().max(2000).default(''),
  previewImage: optionalNullableString,
  demoUrl: optionalNullableString,
  price: optionalNullablePrice,
  currency: z.string().trim().toUpperCase().regex(currencyPattern).default('SYP'),
  status: statusSchema.default('coming_soon'),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(100_000).default(0),
}).strict()

export const templatePatchSchema = z.object({
  nameAr: z.string().trim().min(1).max(160).optional(),
  nameEn: z.string().trim().min(1).max(160).optional(),
  slug: z.string().trim().toLowerCase().min(2).max(120).regex(slugPattern).optional(),
  categoryId: z.string().trim().min(1).max(64).optional(),
  descriptionAr: z.string().trim().max(2000).optional(),
  descriptionEn: z.string().trim().max(2000).optional(),
  previewImage: optionalNullableString,
  demoUrl: optionalNullableString,
  price: optionalNullablePrice,
  currency: z.string().trim().toUpperCase().regex(currencyPattern).optional(),
  status: statusSchema.optional(),
  isPublished: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(100_000).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, { message: 'At least one field must be updated.' })

export const rawTemplateRecordSchema = z.record(z.string(), z.unknown())

export const templateBulkImportSchema = z.object({
  items: z.array(rawTemplateRecordSchema).min(1).max(200),
  skipExisting: z.boolean().default(true),
}).strict()

export const templateBulkPublishSchema = z.object({
  ids: z.array(z.string().trim().min(1).max(100)).min(1).max(200),
  isPublished: z.boolean(),
}).strict()

export interface TemplateListFilters {
  search: string
  category: string
  status?: TemplateReadinessStatus
  published?: boolean
  featured?: boolean
  sort: AdminTemplateSortOption
  page: number
  pageSize: number
}

export interface PublicTemplateListFilters {
  search: string
  category: string
  status?: TemplateReadinessStatus
  featured?: boolean
  sort: AdminTemplateSortOption
}

export function parsePublicTemplateListQuery(query: Record<string, string | undefined>): PublicTemplateListFilters {
  const rawStatus = query.status?.trim()
  const statusResult = rawStatus ? statusSchema.safeParse(rawStatus) : null
  if (statusResult && !statusResult.success) throw new ApiError('VALIDATION_ERROR', 'Invalid status filter.', 422)

  const rawSort = query.sort?.trim() || 'sort_order'
  const sortResult = sortSchema.safeParse(rawSort)
  if (!sortResult.success) throw new ApiError('VALIDATION_ERROR', 'Invalid sort parameter.', 422)

  const rawFeatured = query.featured?.trim().toLowerCase()
  let featured: boolean | undefined
  if (rawFeatured === 'true' || rawFeatured === '1') featured = true
  else if (rawFeatured === 'false' || rawFeatured === '0') featured = false
  else if (rawFeatured) throw new ApiError('VALIDATION_ERROR', 'Invalid featured filter.', 422)

  return {
    search: (query.search ?? '').trim().slice(0, 120),
    category: (query.category ?? '').trim().slice(0, 64),
    status: statusResult?.data,
    featured,
    sort: sortResult.data,
  }
}

export function parseTemplateListQuery(query: Record<string, string | undefined>): TemplateListFilters {
  const rawStatus = query.status?.trim()
  const statusResult = rawStatus ? statusSchema.safeParse(rawStatus) : null
  if (statusResult && !statusResult.success) throw new ApiError('VALIDATION_ERROR', 'Invalid status filter.', 422)

  const rawSort = query.sort?.trim() || 'sort_order'
  const sortResult = sortSchema.safeParse(rawSort)
  if (!sortResult.success) throw new ApiError('VALIDATION_ERROR', 'Invalid sort parameter.', 422)

  const parseBooleanParam = (raw: string | undefined, name: string): boolean | undefined => {
    if (raw === undefined || raw.trim() === '') return undefined
    const normalized = raw.trim().toLowerCase()
    if (normalized === 'true' || normalized === '1') return true
    if (normalized === 'false' || normalized === '0') return false
    throw new ApiError('VALIDATION_ERROR', `Invalid ${name} filter.`, 422)
  }

  const rawPage = query.page ? Number(query.page) : 1
  const rawPageSize = query.pageSize ? Number(query.pageSize) : 20
  if (!Number.isInteger(rawPage) || rawPage < 1 || rawPage > 10_000) throw new ApiError('VALIDATION_ERROR', 'Invalid page parameter.', 422)
  if (!Number.isInteger(rawPageSize) || rawPageSize < 1 || rawPageSize > 100) throw new ApiError('VALIDATION_ERROR', 'Invalid pageSize parameter.', 422)

  return {
    search: (query.search ?? '').trim().slice(0, 120),
    category: (query.category ?? '').trim().slice(0, 64),
    status: statusResult?.data,
    published: parseBooleanParam(query.published, 'published'),
    featured: parseBooleanParam(query.featured, 'featured'),
    sort: sortResult.data,
    page: rawPage,
    pageSize: rawPageSize,
  }
}

export async function readTemplateJson<S extends z.ZodTypeAny>(request: Request, schema: S, maxBytes = MAX_STANDARD_JSON_BYTES): Promise<z.output<S>> {
  let value: unknown
  try {
    const text = await request.text()
    if (new TextEncoder().encode(text).length > maxBytes) throw new ApiError('BODY_TOO_LARGE', 'The request body is too large.', 413)
    value = JSON.parse(text)
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('VALIDATION_ERROR', 'A valid JSON request is required.', 422)
  }
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new ApiError('VALIDATION_ERROR', 'Please check the template fields.', 422, result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })))
  }
  return result.data
}

export interface NormalizedTemplatePayload {
  id?: string
  nameAr: string
  nameEn: string
  slug: string
  categoryId: string
  descriptionAr: string
  descriptionEn: string
  previewImage: string | null
  demoUrl: string | null
  price: number | null
  currency: string
  status: TemplateReadinessStatus
  isPublished: boolean
  isFeatured: boolean
  sortOrder: number
}

export function normalizeTemplateCreateInput(raw: unknown): NormalizedTemplatePayload {
  const parsed = templateCreateSchema.safeParse(raw)
  if (!parsed.success) {
    throw new ApiError('VALIDATION_ERROR', 'Please check the template fields.', 422, parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })))
  }
  const data = parsed.data
  const previewImage = normalizeSafeUrlOrPath(data.previewImage, 'previewImage')
  const demoUrl = normalizeSafeUrlOrPath(data.demoUrl, 'demoUrl')
  assertHasPreviewOrDemo(previewImage, demoUrl)
  return {
    id: data.id,
    nameAr: data.nameAr,
    nameEn: data.nameEn,
    slug: data.slug,
    categoryId: data.categoryId,
    descriptionAr: data.descriptionAr,
    descriptionEn: data.descriptionEn,
    previewImage,
    demoUrl,
    price: normalizePrice(data.price),
    currency: data.currency,
    status: data.status,
    isPublished: data.isPublished,
    isFeatured: data.isFeatured,
    sortOrder: data.sortOrder,
  }
}

export function detectImageSignature(bytes: Uint8Array): { contentType: 'image/jpeg' | 'image/png' | 'image/webp'; extension: 'jpg' | 'png' | 'webp' } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { contentType: 'image/jpeg', extension: 'jpg' }
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return { contentType: 'image/png', extension: 'png' }
  }
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return { contentType: 'image/webp', extension: 'webp' }
  }
  return null
}

export async function validateTemplateImageUpload(file: File): Promise<{ bytes: Uint8Array; contentType: 'image/jpeg' | 'image/png' | 'image/webp'; extension: 'jpg' | 'png' | 'webp' }> {
  if (file.size <= 0) throw new ApiError('INVALID_IMAGE_FILE', 'Uploaded image file is empty.', 422)
  if (file.size > MAX_TEMPLATE_IMAGE_BYTES) throw new ApiError('IMAGE_TOO_LARGE', 'Image file must not exceed 5 MB.', 413)
  const declaredMime = file.type.trim().toLowerCase()
  if (!allowedMimeToExtension.has(declaredMime)) {
    throw new ApiError('INVALID_IMAGE_FILE', 'Only JPG, PNG, and WebP images are supported.', 415)
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.byteLength > MAX_TEMPLATE_IMAGE_BYTES) throw new ApiError('IMAGE_TOO_LARGE', 'Image file must not exceed 5 MB.', 413)
  const detected = detectImageSignature(bytes)
  if (!detected || detected.contentType !== declaredMime) {
    throw new ApiError('INVALID_IMAGE_FILE', 'File contents do not match a valid JPG, PNG, or WebP image.', 422)
  }
  return { bytes, contentType: detected.contentType, extension: detected.extension }
}

export function isValidMediaFilename(filename: string): boolean {
  return mediaFilenamePattern.test(filename)
}
