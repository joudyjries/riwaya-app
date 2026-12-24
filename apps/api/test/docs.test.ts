import assert from 'node:assert/strict'
import test from 'node:test'

import { app } from '../src/app'

const localEnv = {
  API_VERSION: 'v1',
  ENVIRONMENT: 'local',
  CORS_ALLOWED_ORIGINS: 'http://127.0.0.1:5160,http://127.0.0.1:8787',
  APP_ORIGIN: 'http://127.0.0.1:5160',
}

interface OpenApiSpec {
  openapi: string
  tags: { name: string }[]
  paths: Record<string, Record<string, Record<string, unknown>>>
  components: {
    schemas: Record<string, { properties?: Record<string, unknown> }>
    securitySchemes: Record<string, unknown>
  }
}

test('Swagger UI, OpenAPI JSON, and init script are served in local development on loopback hosts', async () => {
  const htmlRes = await app.request('http://127.0.0.1:8787/docs', {}, localEnv)
  assert.equal(htmlRes.status, 200)
  assert.match(htmlRes.headers.get('content-type') ?? '', /text\/html/i)
  assert.match(htmlRes.headers.get('content-security-policy') ?? '', /script-src 'self' https:\/\/cdn\.jsdelivr\.net/)
  assert.equal(htmlRes.headers.get('cache-control'), 'no-store')
  const html = await htmlRes.text()
  assert.match(html, /swagger-ui-dist@5\.20\.1/)
  assert.match(html, /\/docs\/init\.js/)
  assert.match(html, /\/cdn-cgi\/local\/explorer/)

  const jsRes = await app.request('http://127.0.0.1:8787/docs/init.js', {}, localEnv)
  assert.equal(jsRes.status, 200)
  assert.match(jsRes.headers.get('content-type') ?? '', /application\/javascript/i)
  assert.equal(jsRes.headers.get('content-security-policy'), "default-src 'none'")
  assert.match(await jsRes.text(), /url:\s*'\/openapi\.json'/)

  const specRes = await app.request('http://127.0.0.1:8787/openapi.json', {}, localEnv)
  assert.equal(specRes.status, 200)
  assert.equal(specRes.headers.get('content-security-policy'), "default-src 'none'")
  const spec = await specRes.json() as OpenApiSpec
  assert.equal(spec.openapi, '3.1.0')
  assert.deepEqual(spec.tags.map((tag) => tag.name), ['System', 'Authentication', 'Customers', 'Invitations', 'Templates', 'Categories', 'Orders', 'Admin'])
  assert.ok(spec.components.securitySchemes.sessionCookie)
  assert.ok(spec.components.securitySchemes.csrfToken)
})

test('API documentation is blocked outside local development and on non-loopback hosts', async () => {
  for (const environment of ['staging', 'production', 'test']) {
    for (const path of ['/docs', '/openapi.json', '/docs/init.js']) {
      const response = await app.request(`http://127.0.0.1:8787${path}`, {}, { ...localEnv, ENVIRONMENT: environment })
      assert.equal(response.status, 404, `${environment} ${path} should return 404`)
    }
  }
  const nonLoopback = await app.request('https://riwaya.example/docs', {}, localEnv)
  assert.equal(nonLoopback.status, 404)
})

test('every documented OpenAPI endpoint matches an actual registered API route and vice versa', async () => {
  const specRes = await app.request('http://127.0.0.1:8787/openapi.json', {}, localEnv)
  const spec = await specRes.json() as OpenApiSpec

  const documented = new Set<string>()
  for (const [path, operations] of Object.entries(spec.paths)) {
    for (const method of Object.keys(operations)) {
      documented.add(`${method.toUpperCase()} ${path}`)
    }
  }

  const registered = new Set<string>()
  const httpMethods = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])
  for (const route of app.routes) {
    const method = route.method.toUpperCase()
    if (!httpMethods.has(method) || !route.path.startsWith('/api/v1/')) continue
    const normalizedPath = route.path.replace(/:([a-zA-Z0-9_]+)/g, '{$1}')
    registered.add(`${method} ${normalizedPath}`)
  }

  assert.deepEqual([...documented].sort(), [...registered].sort())
  assert.equal(documented.size, 48)
})

test('OpenAPI response schemas never expose sensitive database fields', async () => {
  const specRes = await app.request('http://127.0.0.1:8787/openapi.json', {}, localEnv)
  const spec = await specRes.json() as OpenApiSpec
  const forbiddenProperties = ['password_hash', 'passwordHash', 'token_hash', 'tokenHash', 'consume_nonce', 'consumeNonce', 'auth_version', 'authVersion']

  for (const [schemaName, schema] of Object.entries(spec.components.schemas)) {
    const propNames = Object.keys(schema.properties ?? {})
    for (const forbidden of forbiddenProperties) {
      assert.ok(!propNames.includes(forbidden), `Schema ${schemaName} must not expose ${forbidden}`)
    }
  }
})
