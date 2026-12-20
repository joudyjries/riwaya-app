# RIWAYA Backend Foundation

This document describes the Phase 08.1 local backend foundation for RIWAYA | رِواية.

## Project audit

The existing application is a Vite frontend rooted at `src/`; there was no existing `apps/web` workspace. It remains in place so the current routes, mock services, and visual work are not duplicated or moved. Phase 08.1 adds the following workspaces and local infrastructure:

```text
apps/api/                 Hono + Wrangler Cloudflare Worker
packages/shared/         Shared API response contracts and Zod schemas
database/                D1 migration area reserved for Phase 08.2
tools/dev-all.mjs        Windows-compatible frontend/backend launcher
```

## Requirements

- Node.js `22.20.0` or newer in the Node 22 line
- npm `10.9.3` or newer
- Wrangler `4.176.0` (installed locally in `apps/api`)

Install all workspace dependencies from the repository root:

```powershell
npm install
Copy-Item apps/api/.dev.vars.example apps/api/.dev.vars
```

The copied `.dev.vars` file is local-only and is ignored by Git. Replace placeholder values only when a local secret is needed.

## Development commands

Run the frontend on port `5173`:

```powershell
npm run dev:web
```

Run the Worker on port `8787` with local D1 and R2 bindings:

```powershell
npm run dev:api
```

Run both processes together:

```powershell
npm run dev:all
```

Quality and build commands:

```powershell
npm run typecheck
npm run lint
npm run test:api
npm run build
```

The frontend defaults to `/api/v1` and Vite proxies `/api/*` to `http://127.0.0.1:8787` during development. Set `VITE_API_BASE_URL` in a local frontend env file to use another API origin.

## Local API endpoints

```text
GET http://127.0.0.1:8787/api/v1/health
GET http://127.0.0.1:8787/api/v1/version
GET http://127.0.0.1:8787/api/v1/ready
```

Responses use the shared envelope:

```json
{
  "success": true,
  "data": {},
  "meta": { "requestId": "...", "apiVersion": "v1" }
}
```

Errors use `success: false` with a stable `error.code`, a human-readable message, and the same request metadata.

## Wrangler and local bindings

`apps/api/wrangler.jsonc` defines:

- Worker name: `riwaya-api`
- Entry point: `apps/api/src/index.ts`
- API version: `v1`
- D1 binding: `DB`, local database name `riwaya-db-local`
- R2 binding: `MEDIA_BUCKET`, local bucket `riwaya-media-local`
- Local, staging, and production variable placeholders

Wrangler creates only its local emulation state under `.wrangler/`. No remote D1 database, R2 bucket, deployment, remote migration, or paid service is created by this phase.

The migration command is prepared for the next phase:

```powershell
npm run db:migrate:local
npm run db:migrate:local:dry
```

There are intentionally no application tables in Phase 08.1; the migration directory contains a README placeholder until the Phase 08.2 data model is approved.

## Backend structure

```text
apps/api/src/
├── index.ts                 Worker entry point
├── app.ts                   Hono app, middleware, error and 404 handlers
├── config/                  Runtime configuration and constants
├── routes/                  Versioned HTTP routes
├── modules/                 Feature module boundaries
├── middleware/              Request context, CORS, security, auth and validation
├── services/                Readiness and future business services
├── repositories/            D1 and R2 access boundaries
├── validators/              Reserved for feature validators
├── types/                   Typed Worker bindings and API types
├── utils/                   Unified response helpers
└── errors/                  Domain/API error types
```

Authentication and authorization are extension points only. No user authentication, token verification, permissions, rate limiting, or payment behavior is enabled in this phase.

## Frontend API preparation

`src/services/api/client.ts` now provides:

- `VITE_API_BASE_URL` support with `/api/v1` as the safe local default
- request correlation via `X-Request-ID`
- `X-Client: riwaya-web`
- a 15-second timeout
- conversion of the unified API error envelope into `ApiClientError`

`src/services/api/health.service.ts` exposes health, version, and readiness calls. Existing mock services remain the source of product data until their matching backend modules are implemented.

## Phase boundary

This foundation intentionally stops before full D1 schema design, authentication, business routes, media uploads, Cloudflare deployment, remote migrations, and production secrets. Those are planned for later phases.

