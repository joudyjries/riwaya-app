import { Hono } from 'hono'
import { authenticationMiddleware, requireAuthentication } from '../../middleware/auth'
import { requireRole } from '../../middleware/authorization'
import { protectAuthRequests } from '../auth/request-protection'
import type { ApiEnv } from '../../types/env'
import { success } from '../../utils/response'
import {
  categoriesDatabase,
  createAdminCategory,
  deleteAdminCategory,
  listAdminCategories,
  listPublicCategories,
  updateAdminCategory,
} from './repository'
import {
  categoryCreateSchema,
  categoryPatchSchema,
  normalizeCategoryCreateInput,
  normalizeCategoryPatchInput,
  parseAdminCategoryListQuery,
  readCategoryJson,
} from './schemas'

export const publicCategoriesRoutes = new Hono<ApiEnv>()

publicCategoriesRoutes.get('/categories', async (c) => {
  const result = await listPublicCategories(categoriesDatabase(c.env))
  c.header('Cache-Control', 'no-store')
  return success(c, result)
})

export const adminCategoriesRoutes = new Hono<ApiEnv>()

adminCategoriesRoutes.use('/admin/categories', async (c, next) => (c.get('auth') ? next() : authenticationMiddleware(c, next)), requireAuthentication, protectAuthRequests, requireRole('admin'))
adminCategoriesRoutes.use('/admin/categories/*', async (c, next) => (c.get('auth') ? next() : authenticationMiddleware(c, next)), requireAuthentication, protectAuthRequests, requireRole('admin'))

adminCategoriesRoutes.get('/admin/categories', async (c) => {
  const filters = parseAdminCategoryListQuery({
    search: c.req.query('search'),
    visible: c.req.query('visible'),
    sort: c.req.query('sort'),
  })
  const result = await listAdminCategories(categoriesDatabase(c.env), filters)
  return success(c, result)
})

adminCategoriesRoutes.post('/admin/categories', async (c) => {
  const raw = await readCategoryJson(c.req.raw, categoryCreateSchema)
  const normalized = normalizeCategoryCreateInput(raw)
  const category = await createAdminCategory(categoriesDatabase(c.env), normalized)
  return success(c, { category }, 201)
})

adminCategoriesRoutes.patch('/admin/categories/:id', async (c) => {
  const raw = await readCategoryJson(c.req.raw, categoryPatchSchema)
  const patch = normalizeCategoryPatchInput(raw)
  const category = await updateAdminCategory(categoriesDatabase(c.env), c.req.param('id'), patch)
  return success(c, { category })
})

adminCategoriesRoutes.delete('/admin/categories/:id', async (c) => {
  const result = await deleteAdminCategory(categoriesDatabase(c.env), c.req.param('id'))
  return success(c, result)
})
