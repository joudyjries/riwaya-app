import { cors } from 'hono/cors'

export const corsMiddleware = cors({
  origin: (origin, c) => {
    if (!origin) return '*'
    const allowed = c.get('runtimeConfig').allowedOrigins
    return allowed.includes('*') || allowed.includes(origin) ? origin : undefined
  },
  allowHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Client'],
  exposeHeaders: ['X-Request-ID'],
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  maxAge: 600,
})
