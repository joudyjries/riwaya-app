import { z } from 'zod'
import type {
  AdminCategoryCreateInput,
  AdminCategoryPatchInput,
  AdminCategorySortOption,
} from '../../../../packages/shared/src/categories'
import { ApiError } from '../../errors/api-error'

const MAX_CATEGORY_JSON_BYTES = 16 * 1024
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const idPattern = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/
const sortSchema = z.enum(['sort_order', 'name', 'templates_desc'])
const optionalNullableCover = z.union([z.string().max(500), z.null()]).optional()

function hasUnsafeChars(value: string): boolean {
  if (value.includes('..') || value.includes('\\')) return true
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)
    if (code <= 32 || code === 127) return true
  }
  return false
}

export function normalizeCategoryCoverImage(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null
  if (typeof raw !== 'string') throw new ApiError('VALIDATION_ERROR', 'Invalid coverImage value.', 422)
  const value = raw.trim()
  if (!value) return null
  if (value.length > 500) throw new ApiError('VALIDATION_ERROR', 'coverImage exceeds maximum length.', 422)
  if (/^data:/i.test(value)) {
    throw new ApiError('BASE64_NOT_ALLOWED', 'Base64 images cannot be stored in D1. Upload an image file or provide a valid path or URL.', 422)
  }
  if (hasUnsafeChars(value)) throw new ApiError('VALIDATION_ERROR', 'Invalid characters in coverImage.', 422)
  if (value.startsWith('/')) {
    if (value.startsWith('//')) throw new ApiError('VALIDATION_ERROR', 'Protocol-relative coverImage is not allowed.', 422)
    return value
  }
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    throw new ApiError('VALIDATION_ERROR', 'coverImage must be a relative path starting with / or a valid HTTP(S) URL.', 422)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ApiError('VALIDATION_ERROR', 'coverImage must use http or https.', 422)
  }
  return parsed.href
}

export const categoryCreateSchema = z.object({
  id: z.string().trim().toLowerCase().min(2).max(64).regex(idPattern).optional(),
  slug: z.string().trim().toLowerCase().min(2).max(64).regex(slugPattern),
  nameAr: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  descriptionAr: z.string().trim().max(400).default(''),
  descriptionEn: z.string().trim().max(400).default(''),
  coverImage: optionalNullableCover,
  sortOrder: z.number().int().min(0).max(10_000).default(0),
  isVisible: z.boolean().default(true),
}).strict()

export const categoryPatchSchema = z.object({
  slug: z.string().trim().toLowerCase().min(2).max(64).regex(slugPattern).optional(),
  nameAr: z.string().trim().min(1).max(120).optional(),
  nameEn: z.string().trim().min(1).max(120).optional(),
  descriptionAr: z.string().trim().max(400).optional(),
  descriptionEn: z.string().trim().max(400).optional(),
  coverImage: optionalNullableCover,
  sortOrder: z.number().int().min(0).max(10_000).optional(),
  isVisible: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, { message: 'At least one field must be updated.' })

export interface AdminCategoryListFilters {
  search: string
  visible?: boolean
  sort: AdminCategorySortOption
}

export function parseAdminCategoryListQuery(query: Record<string, string | undefined>): AdminCategoryListFilters {
  const rawSort = query.sort?.trim() || 'sort_order'
  const sortResult = sortSchema.safeParse(rawSort)
  if (!sortResult.success) throw new ApiError('VALIDATION_ERROR', 'Invalid sort parameter.', 422)

  const rawVisible = query.visible?.trim().toLowerCase()
  let visible: boolean | undefined
  if (rawVisible === 'true' || rawVisible === '1') visible = true
  else if (rawVisible === 'false' || rawVisible === '0') visible = false
  else if (rawVisible) throw new ApiError('VALIDATION_ERROR', 'Invalid visible filter.', 422)

  return {
    search: (query.search ?? '').trim().slice(0, 120),
    visible,
    sort: sortResult.data,
  }
}

export async function readCategoryJson<S extends z.ZodTypeAny>(request: Request, schema: S): Promise<z.output<S>> {
  const contentType = request.headers.get('content-type') ?? ''
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new ApiError('CONTENT_TYPE_REQUIRED', 'Content-Type must be application/json.', 415)
  }
  let value: unknown
  try {
    const text = await request.text()
    if (new TextEncoder().encode(text).length > MAX_CATEGORY_JSON_BYTES) throw new ApiError('BODY_TOO_LARGE', 'The request body is too large.', 413)
    value = JSON.parse(text)
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('VALIDATION_ERROR', 'A valid JSON request is required.', 422)
  }
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new ApiError(
      'VALIDATION_ERROR',
      'Please check the category fields.',
      422,
      result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    )
  }
  return result.data
}

export function normalizeCategoryCreateInput(raw: z.output<typeof categoryCreateSchema>): Required<Omit<AdminCategoryCreateInput, 'id'>> & { id: string } {
  return {
    id: raw.id ?? raw.slug,
    slug: raw.slug,
    nameAr: raw.nameAr,
    nameEn: raw.nameEn,
    descriptionAr: raw.descriptionAr,
    descriptionEn: raw.descriptionEn,
    coverImage: normalizeCategoryCoverImage(raw.coverImage),
    sortOrder: raw.sortOrder,
    isVisible: raw.isVisible,
  }
}

export function normalizeCategoryPatchInput(raw: z.output<typeof categoryPatchSchema>): AdminCategoryPatchInput {
  return {
    slug: raw.slug,
    nameAr: raw.nameAr,
    nameEn: raw.nameEn,
    descriptionAr: raw.descriptionAr,
    descriptionEn: raw.descriptionEn,
    coverImage: raw.coverImage === undefined ? undefined : normalizeCategoryCoverImage(raw.coverImage),
    sortOrder: raw.sortOrder,
    isVisible: raw.isVisible,
  }
}
