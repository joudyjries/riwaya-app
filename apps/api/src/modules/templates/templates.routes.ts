import { Hono } from 'hono'
import { ApiError } from '../../errors/api-error'
import { authenticationMiddleware, requireAuthentication } from '../../middleware/auth'
import { requireRole } from '../../middleware/authorization'
import { protectAuthRequests } from '../auth/request-protection'
import type { ApiEnv } from '../../types/env'
import { success } from '../../utils/response'
import {
  bulkImportAdminTemplates,
  bulkPublishAdminTemplates,
  createAdminTemplate,
  deleteAdminTemplate,
  getAdminTemplateById,
  listAdminTemplates,
  listPublicTemplates,
  templatesDatabase,
  updateAdminTemplate,
} from './repository'
import {
  isValidMediaFilename,
  MAX_BULK_IMPORT_BYTES,
  normalizeTemplateCreateInput,
  parsePublicTemplateListQuery,
  parseTemplateListQuery,
  rawTemplateRecordSchema,
  readTemplateJson,
  templateBulkImportSchema,
  templateBulkPublishSchema,
  templatePatchSchema,
  validateTemplateImageUpload,
} from './schemas'

export const publicTemplatesRoutes = new Hono<ApiEnv>()

publicTemplatesRoutes.get('/templates', async (c) => {
  const filters = parsePublicTemplateListQuery({
    search: c.req.query('search'),
    category: c.req.query('category'),
    status: c.req.query('status'),
    featured: c.req.query('featured'),
    sort: c.req.query('sort'),
  })
  const result = await listPublicTemplates(templatesDatabase(c.env), filters)
  c.header('Cache-Control', 'no-store')
  return success(c, result)
})

export const adminTemplatesRoutes = new Hono<ApiEnv>()

adminTemplatesRoutes.use('/admin/templates', async (c, next) => (c.get('auth') ? next() : authenticationMiddleware(c, next)), requireAuthentication, protectAuthRequests, requireRole('admin'))
adminTemplatesRoutes.use('/admin/templates/*', async (c, next) => (c.get('auth') ? next() : authenticationMiddleware(c, next)), requireAuthentication, protectAuthRequests, requireRole('admin'))

adminTemplatesRoutes.get('/admin/templates', async (c) => {
  const filters = parseTemplateListQuery({
    search: c.req.query('search'),
    category: c.req.query('category'),
    status: c.req.query('status'),
    published: c.req.query('published'),
    featured: c.req.query('featured'),
    sort: c.req.query('sort'),
    page: c.req.query('page'),
    pageSize: c.req.query('pageSize'),
  })
  const result = await listAdminTemplates(templatesDatabase(c.env), filters)
  return success(c, result)
})

adminTemplatesRoutes.post('/admin/templates/bulk-import', async (c) => {
  const input = await readTemplateJson(c.req.raw, templateBulkImportSchema, MAX_BULK_IMPORT_BYTES)
  const result = await bulkImportAdminTemplates(templatesDatabase(c.env), input.items, input.skipExisting)
  return success(c, result)
})

adminTemplatesRoutes.post('/admin/templates/bulk-publish', async (c) => {
  const input = await readTemplateJson(c.req.raw, templateBulkPublishSchema)
  const result = await bulkPublishAdminTemplates(templatesDatabase(c.env), input.ids, input.isPublished)
  return success(c, result)
})

adminTemplatesRoutes.post('/admin/templates/upload-image', async (c) => {
  const bucket = c.env.MEDIA_BUCKET
  if (!bucket?.put) throw new ApiError('MEDIA_UNAVAILABLE', 'Local R2 media bucket is not configured.', 503)

  let formData: FormData
  try {
    formData = await c.req.formData()
  } catch {
    throw new ApiError('INVALID_IMAGE_FILE', 'A valid multipart/form-data upload containing a file field is required.', 422)
  }

  const uploaded = formData.get('file')
  if (!uploaded || typeof uploaded === 'string' || typeof uploaded.arrayBuffer !== 'function') {
    throw new ApiError('INVALID_IMAGE_FILE', 'An image file field named "file" is required.', 422)
  }

  const { bytes, contentType, extension } = await validateTemplateImageUpload(uploaded)
  const filename = `${crypto.randomUUID()}.${extension}`
  const key = `templates/${filename}`

  await bucket.put(key, bytes, {
    httpMetadata: {
      contentType,
      cacheControl: 'public, max-age=31536000, immutable',
    },
  })

  return success(
    c,
    {
      key,
      url: `/api/v1/media/templates/${filename}`,
      contentType,
      size: bytes.byteLength,
    },
    201,
  )
})

adminTemplatesRoutes.get('/admin/templates/:id', async (c) => {
  const template = await getAdminTemplateById(templatesDatabase(c.env), c.req.param('id'))
  return success(c, { template })
})

adminTemplatesRoutes.post('/admin/templates', async (c) => {
  const raw = await readTemplateJson(c.req.raw, rawTemplateRecordSchema)
  const normalized = normalizeTemplateCreateInput(raw)
  const template = await createAdminTemplate(templatesDatabase(c.env), normalized)
  return success(c, { template }, 201)
})

adminTemplatesRoutes.patch('/admin/templates/:id', async (c) => {
  const patch = await readTemplateJson(c.req.raw, templatePatchSchema)
  const template = await updateAdminTemplate(templatesDatabase(c.env), c.req.param('id'), patch)
  return success(c, { template })
})

adminTemplatesRoutes.delete('/admin/templates/:id', async (c) => {
  const result = await deleteAdminTemplate(templatesDatabase(c.env), c.req.param('id'))
  return success(c, result)
})

export const templateMediaRoutes = new Hono<ApiEnv>()

templateMediaRoutes.get('/media/templates/:filename', async (c) => {
  const filename = c.req.param('filename')
  if (!isValidMediaFilename(filename)) {
    throw new ApiError('NOT_FOUND', 'Media asset not found.', 404)
  }
  const bucket = c.env.MEDIA_BUCKET
  if (!bucket?.get) throw new ApiError('MEDIA_UNAVAILABLE', 'Local R2 media bucket is not configured.', 503)

  const object = await bucket.get(`templates/${filename}`)
  if (!object) throw new ApiError('NOT_FOUND', 'Media asset not found.', 404)

  const body = await object.arrayBuffer()
  const contentType = object.httpMetadata?.contentType ?? (filename.endsWith('.png') ? 'image/png' : filename.endsWith('.webp') ? 'image/webp' : 'image/jpeg')
  const headers = new Headers({
    'Content-Type': contentType,
    'Cache-Control': object.httpMetadata?.cacheControl ?? 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-site',
  })
  if (object.httpEtag) headers.set('ETag', object.httpEtag)
  return new Response(body, { status: 200, headers })
})
