import { Hono } from 'hono'
import { authenticationMiddleware, requireAuthentication } from '../../middleware/auth'
import { requireRole } from '../../middleware/authorization'
import { protectAuthRequests } from '../auth/request-protection'
import type { ApiEnv } from '../../types/env'
import { success } from '../../utils/response'
import {
  createPublicOrder,
  deleteAdminOrder,
  getAdminOrderById,
  listAdminOrders,
  ordersDatabase,
  updateAdminOrder,
} from './repository'
import {
  adminOrderPatchSchema,
  normalizeAdminOrderPatch,
  normalizePublicOrderInput,
  parseAdminOrderListQuery,
  publicOrderCreateSchema,
  readOrderJson,
} from './schemas'

export const publicOrdersRoutes = new Hono<ApiEnv>()

publicOrdersRoutes.post('/orders', async (c) => {
  const raw = await readOrderJson(c.req.raw, publicOrderCreateSchema)
  const normalized = normalizePublicOrderInput(raw)
  const order = await createPublicOrder(ordersDatabase(c.env), normalized)
  return success(c, { order }, 201)
})

export const adminOrdersRoutes = new Hono<ApiEnv>()

adminOrdersRoutes.use('/admin/orders', async (c, next) => (c.get('auth') ? next() : authenticationMiddleware(c, next)), requireAuthentication, protectAuthRequests, requireRole('admin'))
adminOrdersRoutes.use('/admin/orders/*', async (c, next) => (c.get('auth') ? next() : authenticationMiddleware(c, next)), requireAuthentication, protectAuthRequests, requireRole('admin'))

adminOrdersRoutes.get('/admin/orders', async (c) => {
  const filters = parseAdminOrderListQuery({
    search: c.req.query('search'),
    status: c.req.query('status'),
    paymentStatus: c.req.query('paymentStatus'),
    occasion: c.req.query('occasion'),
    sort: c.req.query('sort'),
    page: c.req.query('page'),
    pageSize: c.req.query('pageSize'),
  })
  const result = await listAdminOrders(ordersDatabase(c.env), filters)
  return success(c, result)
})

adminOrdersRoutes.get('/admin/orders/:id', async (c) => {
  const order = await getAdminOrderById(ordersDatabase(c.env), c.req.param('id'))
  return success(c, { order })
})

adminOrdersRoutes.patch('/admin/orders/:id', async (c) => {
  const raw = await readOrderJson(c.req.raw, adminOrderPatchSchema)
  const patch = normalizeAdminOrderPatch(raw)
  const order = await updateAdminOrder(ordersDatabase(c.env), c.req.param('id'), patch)
  return success(c, { order })
})

adminOrdersRoutes.delete('/admin/orders/:id', async (c) => {
  const result = await deleteAdminOrder(ordersDatabase(c.env), c.req.param('id'))
  return success(c, result)
})
