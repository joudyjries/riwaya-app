import { cors } from 'hono/cors'

export const corsMiddleware = cors({
  origin: (origin, c) => {
    if (!origin) return undefined
    const allowed = c.get('runtimeConfig').allowedOrigins
    return allowed.includes(origin) || c.env.APP_ORIGIN === origin ? origin : undefined
  },
  allowHeaders: ['Content-Type', 'X-Riwaya-CSRF', 'X-Request-ID', 'X-Client'],
  credentials: true,
  exposeHeaders: ['X-Request-ID'],
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  maxAge: 600,
})
