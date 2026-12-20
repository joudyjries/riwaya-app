import { secureHeaders } from 'hono/secure-headers'

export const securityHeaders = secureHeaders({
  contentSecurityPolicy: { defaultSrc: ["'none'"] },
  crossOriginEmbedderPolicy: false,
})
