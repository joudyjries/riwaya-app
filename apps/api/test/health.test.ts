import assert from 'node:assert/strict'
import test from 'node:test'

import { app } from '../src/app'

const baseEnv = {
  API_VERSION: 'v1',
  ENVIRONMENT: 'test',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
}

const readyEnv = {
  ...baseEnv,
  DB: {
    prepare: () => ({
      first: async () => ({ ok: 1 }),
    }),
  },
  MEDIA_BUCKET: {
    head: async () => null,
  },
}

test('health endpoint returns a unified response and request id', async () => {
  const response = await app.request('http://localhost/api/v1/health', {
    headers: {
      Origin: 'http://localhost:5173',
      'X-Request-ID': 'test-request-id',
    },
  }, baseEnv)
  const body = await response.json() as { success: boolean; data: { status: string }; meta: { requestId: string } }

  assert.equal(response.status, 200)
  assert.equal(body.success, true)
  assert.equal(body.data.status, 'ok')
  assert.equal(body.meta.requestId, 'test-request-id')
  assert.equal(response.headers.get('X-Request-ID'), 'test-request-id')
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'http://localhost:5173')
})

test('ready endpoint probes local D1 and R2 bindings', async () => {
  const response = await app.request('http://localhost/api/v1/ready', {}, readyEnv)
  const body = await response.json() as { success: boolean; data: { ready: boolean; checks: { d1: { ok: boolean }; r2: { ok: boolean } } } }

  assert.equal(response.status, 200)
  assert.equal(body.success, true)
  assert.equal(body.data.ready, true)
  assert.equal(body.data.checks.d1.ok, true)
  assert.equal(body.data.checks.r2.ok, true)
})

test('ready endpoint reports unavailable bindings with HTTP 503', async () => {
  const response = await app.request('http://localhost/api/v1/ready', {}, baseEnv)
  const body = await response.json() as { success: boolean; error: { code: string } }

  assert.equal(response.status, 503)
  assert.equal(body.success, false)
  assert.equal(body.error.code, 'SERVICE_NOT_READY')
})

test('unknown routes use the unified not-found response', async () => {
  const response = await app.request('http://localhost/api/v1/missing', {}, baseEnv)
  const body = await response.json() as { success: boolean; error: { code: string } }

  assert.equal(response.status, 404)
  assert.equal(body.success, false)
  assert.equal(body.error.code, 'NOT_FOUND')
})
