import { API_PREFIX, SERVICE_NAME, SERVICE_VERSION } from '@/config/constants'

type SchemaObject = Record<string, unknown>

const ref = (name: string): SchemaObject => ({ $ref: `#/components/schemas/${name}` })

const responseRef = (name: string): SchemaObject => ({ $ref: `#/components/responses/${name}` })

const envelope = (dataSchema: SchemaObject): SchemaObject => ({
  type: 'object',
  required: ['success', 'data', 'meta'],
  additionalProperties: false,
  properties: {
    success: { type: 'boolean', const: true },
    data: dataSchema,
    meta: ref('ResponseMeta'),
  },
})

const jsonContent = (schema: SchemaObject, example?: unknown): SchemaObject => ({
  'application/json': example === undefined ? { schema } : { schema, example },
})

const jsonResponse = (description: string, dataSchema: SchemaObject, example?: unknown): SchemaObject => ({
  description,
  content: jsonContent(envelope(dataSchema), example),
})

const errorResponse = (description: string, codes: string[]): SchemaObject => ({
  description: `${description} Error codes: ${codes.join(', ')}.`,
  content: jsonContent(ref('ErrorResponse'), {
    success: false,
    error: { code: codes[0], message: description },
    meta: { requestId: '00000000-0000-4000-8000-000000000001', apiVersion: 'v1' },
  }),
})

const pathIdParameter = (description: string): SchemaObject => ({
  name: 'id',
  in: 'path',
  required: true,
  description,
  schema: { type: 'string', minLength: 1, maxLength: 100 },
  example: '00000000-0000-4000-8000-000000000010',
})

const publicMutationSecurity: SchemaObject[] = [{ csrfToken: [] }]
const authenticatedReadSecurity: SchemaObject[] = [{ sessionCookie: [] }]
const authenticatedMutationSecurity: SchemaObject[] = [{ sessionCookie: [], csrfToken: [] }]

const commonAuthMutationErrors = {
  '403': responseRef('Forbidden'),
  '413': responseRef('PayloadTooLarge'),
  '415': responseRef('UnsupportedMediaType'),
  '422': responseRef('ValidationError'),
  '503': responseRef('ServiceUnavailable'),
}

const sampleMeta = {
  requestId: '00000000-0000-4000-8000-000000000001',
  apiVersion: 'v1',
}

const sampleCustomerUser = {
  id: '00000000-0000-4000-8000-000000000021',
  displayName: 'Layan Al-Ahmad',
  role: 'customer',
  status: 'active',
  email: 'layan@example.local',
  phone: '+963947754167',
  language: 'ar',
  customerId: '00000000-0000-4000-8000-000000000031',
  city: 'Damascus',
  lastLoginAt: '2026-12-24T09:00:00.000Z',
  createdAt: '2026-12-20T09:00:00.000Z',
}

const sampleInvitation = {
  id: '00000000-0000-4000-8000-000000000041',
  customerId: '00000000-0000-4000-8000-000000000031',
  title: 'زفاف ليان وعمر',
  slug: 'layan-omar-wedding',
  status: 'published',
  eventDate: '2027-01-16',
  createdAt: '2026-12-20T10:00:00.000Z',
}

const sampleManagedCustomer = {
  user: sampleCustomerUser,
  internalNotes: 'Verified local customer record',
  invitations: [sampleInvitation],
}

const sampleTemplateCategory = {
  id: 'wedding',
  slug: 'wedding',
  nameAr: 'زفاف',
  nameEn: 'Wedding',
  sortOrder: 1,
}

const samplePublicTemplate = {
  id: 'template-01',
  nameAr: 'نور / زفاف',
  nameEn: 'Noor / Wedding',
  slug: 'noor-wedding',
  categoryId: 'wedding',
  categoryNameAr: 'زفاف',
  categoryNameEn: 'Wedding',
  descriptionAr: 'دعوة زفاف سينمائية بإيقاع تحريري ناعم وتفاصيل ذهبية هادئة.',
  descriptionEn: 'A cinematic wedding invitation with a soft editorial rhythm.',
  previewImage: '/templates/noor-01.svg',
  demoUrl: '/invite/noor-wedding',
  price: 5341.65,
  currency: 'SYP',
  status: 'ready',
  isFeatured: true,
  sortOrder: 1,
}

const sampleTemplate = {
  id: 'template-01',
  nameAr: 'نور / زفاف',
  nameEn: 'Noor / Wedding',
  slug: 'noor-wedding',
  categoryId: 'wedding',
  categoryNameAr: 'زفاف',
  categoryNameEn: 'Wedding',
  descriptionAr: 'دعوة زفاف سينمائية بإيقاع تحريري ناعم وتفاصيل ذهبية هادئة.',
  descriptionEn: 'A cinematic wedding invitation with a soft editorial rhythm.',
  previewImage: '/templates/noor-01.svg',
  demoUrl: '/invite/noor-wedding',
  price: 5341.65,
  currency: 'SYP',
  status: 'ready',
  isPublished: true,
  isFeatured: true,
  sortOrder: 1,
  linkedInvitationsCount: 0,
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
}

const samplePublicCategory = {
  id: 'wedding',
  slug: 'wedding',
  nameAr: 'زفاف',
  nameEn: 'Wedding',
  descriptionAr: 'بداية العمر معًا.',
  descriptionEn: 'The start of forever.',
  coverImage: null,
  sortOrder: 1,
  publishedTemplatesCount: 15,
}

const sampleAdminCategory = {
  ...samplePublicCategory,
  isVisible: true,
  templatesCount: 15,
  createdAt: '2026-12-24T00:00:00.000Z',
  updatedAt: '2026-12-24T00:00:00.000Z',
}

const samplePublicOrderCreated = {
  id: 'ord-00000000-0000-4000-8000-000000000081',
  orderNumber: 'RW-20261224-A1B2C3',
  customerId: '00000000-0000-4000-8000-000000000031',
  status: 'pending_review',
  total: 100000,
  currency: 'SYP',
  createdAt: '2026-12-24T12:00:00.000Z',
}

const sampleAdminOrder = {
  id: 'ord-00000000-0000-4000-8000-000000000081',
  orderNumber: 'RW-20261224-A1B2C3',
  customerId: '00000000-0000-4000-8000-000000000031',
  draftId: 'draft-01',
  templateId: 'design-14',
  templateNameAr: 'بوابة الزمرد',
  templateNameEn: 'Emerald Gate',
  occasionId: 'wedding',
  packageId: 'signature',
  packageNameAr: 'الباقة الفاخرة',
  packageNameEn: 'Signature',
  status: 'pending_review',
  paymentStatus: 'unpaid',
  currency: 'SYP',
  subtotal: 100000,
  total: 100000,
  dueAmount: 100000,
  contact: {
    fullName: 'ليان الأحمد',
    email: 'layan@example.local',
    phone: '+963947754167',
  },
  eventDetails: {
    hostNames: 'زيد وشام',
    groomName: 'زيد',
    brideName: 'شام',
    title: 'دعوة زفاف',
    date: '2027-05-21',
    time: '20:00',
    venue: 'قاعة الياسمين',
    address: 'دمشق',
    mapUrl: '',
    invitationText: 'يسعدنا دعوتكم لحضور حفل زفافنا ومشاركتنا أجمل اللحظات.',
    guestNotes: '',
    timeline: [],
  },
  theme: {
    colorId: 'plum',
    fontId: 'naskh',
    language: 'ar',
    openingEffect: 'page',
    customTexts: { openingLabel: '', rsvpLabel: '', footerNote: '' },
  },
  sections: [],
  features: ['rsvp', 'countdown'],
  media: [],
  pricing: { currency: 'SYP', items: [], subtotal: 100000, total: 100000 },
  orderNotes: '',
  adminNotes: '',
  deliveryDate: '2026-12-31',
  statusHistory: [
    { status: 'pending_review', at: '2026-12-24T12:00:00.000Z', note: 'Order submitted via create invitation wizard.' },
  ],
  createdAt: '2026-12-24T12:00:00.000Z',
  updatedAt: '2026-12-24T12:00:00.000Z',
}

const adminCustomerActionOperation = (
  operationId: string,
  summary: string,
  description: string,
  extraResponses: Record<string, SchemaObject> = {},
): SchemaObject => ({
  tags: ['Admin'],
  operationId,
  summary,
  description: `${description} Requires an authenticated admin session, valid X-Riwaya-CSRF header, and recent authentication within AUTH_RECENT_MINUTES.`,
  security: authenticatedMutationSecurity,
  parameters: [pathIdParameter('Customer account ID (customers.id).')],
  requestBody: {
    required: true,
    content: jsonContent(ref('AccountActionRequest'), { reason: 'Administrative security review' }),
  },
  responses: {
    '200': jsonResponse('Updated managed customer account.', {
      type: 'object',
      required: ['customer'],
      properties: { customer: ref('ManagedCustomer') },
    }, { success: true, data: { customer: sampleManagedCustomer }, meta: sampleMeta }),
    '401': responseRef('Unauthorized'),
    '404': responseRef('NotFound'),
    ...commonAuthMutationErrors,
    ...extraResponses,
  },
})

export function buildOpenApiDocument(serverOrigin: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'RIWAYA Backend API',
      version: SERVICE_VERSION,
      description: [
        `OpenAPI 3.1 specification for the ${SERVICE_NAME} Cloudflare Worker (Hono + D1) backend mounted under ${API_PREFIX}.`,
        'Swagger UI (/docs) and OpenAPI JSON (/openapi.json) are enabled only in local development on loopback hosts.',
        'All protected endpoints enforce real HttpOnly session cookies (riwaya_session_local), X-Riwaya-CSRF verification, Origin allowlists, Content-Type: application/json, role checks, and recent-authentication rules.',
        'Sign in using POST /api/v1/auth/login; Swagger UI automatically sends the HttpOnly session cookie and synchronizes the returned per-session CSRF token in memory.',
        'Only actually implemented backend routes are listed here; Events, RSVP, Guests, Congratulations, and Analytics remain frontend-only until later phases.',
      ].join(' '),
    },
    servers: [
      {
        url: serverOrigin,
        description: 'Local Wrangler Workers runtime (D1 persisted in apps/api/.wrangler/state/v3)',
      },
    ],
    tags: [
      { name: 'System', description: 'Service liveness, API version, and local D1/R2 readiness probes.' },
      { name: 'Authentication', description: 'Real session login, logout, active session management, password updates, and single-use activation/reset flows.' },
      { name: 'Customers', description: 'Administrator customer account directory, creation, inspection, and profile updates.' },
      { name: 'Invitations', description: 'Customer-scoped invitation ownership read endpoints.' },
      { name: 'Templates', description: 'Public published template catalog plus administrator template management, bulk import, visibility controls, and local R2 preview images.' },
      { name: 'Categories', description: 'Public visible occasion categories and administrator category CRUD management.' },
      { name: 'Orders', description: 'Public invitation request submission from the create-invitation wizard and administrator order management.' },
      { name: 'Admin', description: 'Administrator recovery queue, activation/reset link issuance, suspension, deactivation, reactivation, and forced session revocation.' },
    ],
    paths: {
      '/api/v1/health': {
        get: {
          tags: ['System'],
          operationId: 'getHealth',
          summary: 'Service health check',
          description: 'Returns service liveness metadata and active runtime environment.',
          responses: {
            '200': jsonResponse('Service is healthy.', ref('HealthData'), {
              success: true,
              data: { status: 'ok', service: SERVICE_NAME, environment: 'local' },
              meta: sampleMeta,
            }),
          },
        },
      },
      '/api/v1/version': {
        get: {
          tags: ['System'],
          operationId: 'getVersion',
          summary: 'Service and API version metadata',
          description: 'Returns service name, package version, API version, and API base path.',
          responses: {
            '200': jsonResponse('Version metadata.', ref('VersionData'), {
              success: true,
              data: { service: SERVICE_NAME, version: SERVICE_VERSION, apiVersion: 'v1', basePath: API_PREFIX },
              meta: sampleMeta,
            }),
          },
        },
      },
      '/api/v1/ready': {
        get: {
          tags: ['System'],
          operationId: 'getReadiness',
          summary: 'Local D1 and R2 readiness check',
          description: 'Probes the Worker runtime, local D1 database binding, and local R2 media bucket binding.',
          responses: {
            '200': jsonResponse('All local services are ready.', ref('ReadinessReport'), {
              success: true,
              data: {
                ready: true,
                checks: {
                  worker: { ok: true, latencyMs: 0 },
                  d1: { ok: true, latencyMs: 2 },
                  r2: { ok: true, latencyMs: 1 },
                },
              },
              meta: sampleMeta,
            }),
            '503': errorResponse('One or more local bindings are unavailable.', ['SERVICE_NOT_READY']),
          },
        },
      },
      '/api/v1/auth/me': {
        get: {
          tags: ['Authentication'],
          operationId: 'getCurrentSession',
          summary: 'Get authenticated user and session CSRF token',
          description: 'Validates the HttpOnly session cookie against D1 and returns the public user profile and derived per-session CSRF token.',
          security: authenticatedReadSecurity,
          responses: {
            '200': jsonResponse('Current authenticated user and CSRF token.', ref('AuthResult'), {
              success: true,
              data: { user: sampleCustomerUser, csrfToken: 'derived-session-csrf-placeholder' },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/auth/login': {
        post: {
          tags: ['Authentication'],
          operationId: 'login',
          summary: 'Sign in with email or phone and passphrase',
          description: 'Authenticates an active user using PBKDF2-SHA256 verification, issues an opaque HttpOnly SameSite=Lax session cookie, and returns the public user profile and CSRF token. Requires Origin allowlist match, Content-Type: application/json, and X-Riwaya-CSRF: 1.',
          security: publicMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('LoginRequest'), {
              identifier: 'admin@example.local',
              password: 'example-passphrase-15-chars-min',
              remember: false,
            }),
          },
          responses: {
            '200': jsonResponse('Signed in; HttpOnly session cookie set via Set-Cookie.', ref('AuthResult'), {
              success: true,
              data: { user: sampleCustomerUser, csrfToken: 'derived-session-csrf-placeholder' },
              meta: sampleMeta,
            }),
            '401': errorResponse('Invalid credentials or account not active.', ['LOGIN_INVALID']),
            '429': responseRef('RateLimited'),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/auth/logout': {
        post: {
          tags: ['Authentication'],
          operationId: 'logout',
          summary: 'Sign out current session',
          description: 'Revokes the current session in D1 and clears the HttpOnly session cookie.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: false,
            content: jsonContent({ type: 'object', additionalProperties: false }, {}),
          },
          responses: {
            '200': jsonResponse('Current session revoked.', {
              type: 'object',
              required: ['loggedOut'],
              properties: { loggedOut: { type: 'boolean', const: true } },
            }, { success: true, data: { loggedOut: true }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '415': responseRef('UnsupportedMediaType'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/auth/logout-all': {
        post: {
          tags: ['Authentication'],
          operationId: 'logoutAllSessions',
          summary: 'Sign out all active sessions',
          description: 'Increments users.auth_version, revokes every active session for the current user, and clears the session cookie.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: false,
            content: jsonContent({ type: 'object', additionalProperties: false }, {}),
          },
          responses: {
            '200': jsonResponse('All sessions revoked.', {
              type: 'object',
              required: ['loggedOut'],
              properties: { loggedOut: { type: 'boolean', const: true } },
            }, { success: true, data: { loggedOut: true }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '415': responseRef('UnsupportedMediaType'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/auth/sessions': {
        get: {
          tags: ['Authentication'],
          operationId: 'listOwnSessions',
          summary: 'List active sessions for current user',
          description: 'Returns active, non-revoked, non-expired sessions owned by the current user without exposing session tokens or hashes.',
          security: authenticatedReadSecurity,
          responses: {
            '200': jsonResponse('Active user sessions.', {
              type: 'object',
              required: ['sessions'],
              properties: {
                sessions: { type: 'array', items: ref('AuthSession') },
              },
            }, {
              success: true,
              data: {
                sessions: [{
                  id: '00000000-0000-4000-8000-000000000051',
                  createdAt: '2026-12-24T09:00:00.000Z',
                  lastUsedAt: '2026-12-24T09:15:00.000Z',
                  expiresAt: '2026-12-31T09:00:00.000Z',
                  current: true,
                }],
              },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/auth/sessions/{id}': {
        delete: {
          tags: ['Authentication'],
          operationId: 'revokeOwnSession',
          summary: 'Revoke one owned session',
          description: 'Revokes one session owned by the authenticated user. Clears the session cookie if the revoked session is current.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Session ID (sessions.id).')],
          responses: {
            '200': jsonResponse('Session revoked.', {
              type: 'object',
              required: ['revoked', 'current'],
              properties: {
                revoked: { type: 'boolean', const: true },
                current: { type: 'boolean' },
              },
            }, { success: true, data: { revoked: true, current: false }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '404': responseRef('NotFound'),
            '415': responseRef('UnsupportedMediaType'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/auth/reauthenticate': {
        post: {
          tags: ['Authentication'],
          operationId: 'reauthenticate',
          summary: 'Confirm password for recent authentication',
          description: 'Verifies the current password, rotates the HttpOnly session cookie with a fresh authenticated_at timestamp, and returns a new CSRF token required for sensitive operations.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('ReauthRequest'), {
              password: 'example-current-passphrase-2026',
            }),
          },
          responses: {
            '200': jsonResponse('Reauthentication succeeded and session rotated.', ref('AuthResult')),
            '401': errorResponse('Unauthenticated or incorrect password.', ['AUTHENTICATION_REQUIRED', 'LOGIN_INVALID']),
            '429': responseRef('RateLimited'),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/auth/change-password': {
        post: {
          tags: ['Authentication'],
          operationId: 'changePassword',
          summary: 'Change current account passphrase',
          description: 'Requires recent authentication within AUTH_RECENT_MINUTES. Updates the password hash, increments auth_version, revokes other sessions and pending tokens, and rotates the active session.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('ChangePasswordRequest'), {
              currentPassword: 'example-current-passphrase-2026',
              password: 'example-new-strong-passphrase-2027',
            }),
          },
          responses: {
            '200': jsonResponse('Password updated and session rotated.', ref('AuthResult')),
            '401': errorResponse('Unauthenticated or current password invalid.', ['AUTHENTICATION_REQUIRED', 'LOGIN_INVALID']),
            '409': errorResponse('Account state changed concurrently.', ['ACCOUNT_CHANGED']),
            '429': responseRef('RateLimited'),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/auth/forgot-password': {
        post: {
          tags: ['Authentication'],
          operationId: 'requestPasswordRecovery',
          summary: 'Submit administrator-assisted password recovery request',
          description: 'Records a recovery request in D1 and always returns a generic 202 response without disclosing whether the identifier exists. Requires X-Riwaya-CSRF: 1.',
          security: publicMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('ForgotPasswordRequest'), {
              identifier: 'layan@example.local',
            }),
          },
          responses: {
            '202': jsonResponse('Recovery request accepted generically.', {
              type: 'object',
              required: ['requested', 'delivery'],
              properties: {
                requested: { type: 'boolean', const: true },
                delivery: { type: 'string', const: 'administrator_assisted' },
              },
            }, { success: true, data: { requested: true, delivery: 'administrator_assisted' }, meta: sampleMeta }),
            '429': responseRef('RateLimited'),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/auth/token-status': {
        post: {
          tags: ['Authentication'],
          operationId: 'checkAccountTokenStatus',
          summary: 'Validate an activation or password-reset token',
          description: 'Checks whether a 64-character hex token is valid, unconsumed, unrevoked, unexpired, and matches the required account status. Requires X-Riwaya-CSRF: 1.',
          security: publicMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('TokenStatusRequest'), {
              token: '0'.repeat(64),
              kind: 'activation',
            }),
          },
          responses: {
            '200': jsonResponse('Token is valid.', {
              type: 'object',
              required: ['valid'],
              properties: { valid: { type: 'boolean', const: true } },
            }, { success: true, data: { valid: true }, meta: sampleMeta }),
            '400': responseRef('BadRequest'),
            '409': responseRef('Conflict'),
            '410': responseRef('Gone'),
            '429': responseRef('RateLimited'),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/auth/activate': {
        post: {
          tags: ['Authentication'],
          operationId: 'activateAccount',
          summary: 'Activate a pending account with an initial passphrase',
          description: 'Consumes a single-use activation token atomically, stores the PBKDF2-SHA256 hash, activates the user account, revokes any other sessions/tokens, and clears session cookies. Requires X-Riwaya-CSRF: 1.',
          security: publicMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('TokenPasswordRequest'), {
              token: '0'.repeat(64),
              password: 'example-customer-passphrase-2026',
            }),
          },
          responses: {
            '200': jsonResponse('Account activated.', {
              type: 'object',
              required: ['completed', 'next'],
              properties: {
                completed: { type: 'boolean', const: true },
                next: { type: 'string', const: '/login' },
              },
            }, { success: true, data: { completed: true, next: '/login' }, meta: sampleMeta }),
            '400': responseRef('BadRequest'),
            '409': responseRef('Conflict'),
            '410': responseRef('Gone'),
            '429': responseRef('RateLimited'),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/auth/reset-password': {
        post: {
          tags: ['Authentication'],
          operationId: 'resetPassword',
          summary: 'Complete password reset with a single-use token',
          description: 'Consumes a single-use reset token atomically, updates the password hash, increments auth_version, revokes all sessions and pending tokens, and clears session cookies. Requires X-Riwaya-CSRF: 1.',
          security: publicMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('TokenPasswordRequest'), {
              token: '0'.repeat(64),
              password: 'example-customer-passphrase-2027',
            }),
          },
          responses: {
            '200': jsonResponse('Password reset completed.', {
              type: 'object',
              required: ['completed', 'next'],
              properties: {
                completed: { type: 'boolean', const: true },
                next: { type: 'string', const: '/login' },
              },
            }, { success: true, data: { completed: true, next: '/login' }, meta: sampleMeta }),
            '400': responseRef('BadRequest'),
            '409': responseRef('Conflict'),
            '410': responseRef('Gone'),
            '429': responseRef('RateLimited'),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/admin/customers': {
        get: {
          tags: ['Customers'],
          operationId: 'listAdminCustomers',
          summary: 'List managed customer accounts',
          description: 'Returns up to 500 customer accounts ordered by creation date descending. Requires admin role.',
          security: authenticatedReadSecurity,
          responses: {
            '200': jsonResponse('Customer account list.', {
              type: 'object',
              required: ['customers'],
              properties: {
                customers: { type: 'array', items: ref('ManagedCustomerSummary') },
              },
            }, {
              success: true,
              data: { customers: [{ user: sampleCustomerUser, internalNotes: 'Verified local customer record' }] },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
        post: {
          tags: ['Customers'],
          operationId: 'createAdminCustomer',
          summary: 'Create a pending customer account and issue activation link',
          description: 'Creates a pending_activation customer user, customer row, and single-use activation link atomically. Requires admin role, valid session CSRF token, and recent authentication.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('CustomerWriteRequest'), {
              displayName: 'Layan Al-Ahmad',
              email: 'layan@example.local',
              phone: '+963947754167',
              language: 'ar',
              city: 'Damascus',
              internalNotes: 'Local verification account',
            }),
          },
          responses: {
            '201': jsonResponse('Customer account created and activation link issued.', {
              type: 'object',
              required: ['customer', 'link', 'expiresAt'],
              properties: {
                customer: ref('ManagedCustomer'),
                link: { type: 'string', format: 'uri', description: 'One-time activation URL delivered to the customer.' },
                expiresAt: { type: 'string', format: 'date-time' },
              },
            }),
            '401': responseRef('Unauthorized'),
            '409': errorResponse('Email or phone already exists, or account cannot receive an activation link.', ['IDENTIFIER_EXISTS', 'ACCOUNT_UNAVAILABLE']),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/admin/customers/{id}': {
        get: {
          tags: ['Customers'],
          operationId: 'getAdminCustomer',
          summary: 'Get managed customer account details',
          description: 'Returns a single managed customer profile, internal notes, and owned invitation records. Requires admin role.',
          security: authenticatedReadSecurity,
          parameters: [pathIdParameter('Customer account ID (customers.id).')],
          responses: {
            '200': jsonResponse('Managed customer details.', {
              type: 'object',
              required: ['customer'],
              properties: { customer: ref('ManagedCustomer') },
            }, { success: true, data: { customer: sampleManagedCustomer }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '404': responseRef('NotFound'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
        patch: {
          tags: ['Customers'],
          operationId: 'updateAdminCustomer',
          summary: 'Update managed customer account',
          description: 'Updates customer profile, contacts, and internal notes. Changing email or phone revokes active sessions and tokens, clears password credentials, and sets activationRequired to true. Requires admin role and recent authentication.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Customer account ID (customers.id).')],
          requestBody: {
            required: true,
            content: jsonContent(ref('CustomerWriteRequest'), {
              displayName: 'Layan Al-Ahmad',
              email: 'layan@example.local',
              phone: '+963947754167',
              language: 'ar',
              city: 'Damascus',
              internalNotes: 'Updated notes',
            }),
          },
          responses: {
            '200': jsonResponse('Customer updated.', {
              type: 'object',
              required: ['customer', 'activationRequired'],
              properties: {
                customer: ref('ManagedCustomer'),
                activationRequired: { type: 'boolean' },
              },
            }, { success: true, data: { customer: sampleManagedCustomer, activationRequired: false }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '404': responseRef('NotFound'),
            '409': errorResponse('Updated email or phone belongs to another account.', ['IDENTIFIER_EXISTS']),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/customer/invitations': {
        get: {
          tags: ['Invitations'],
          operationId: 'listCustomerInvitations',
          summary: 'List invitations owned by authenticated customer',
          description: 'Returns invitation records strictly scoped to the authenticated customer account. Query parameters such as customerId are ignored on the server to enforce ownership isolation. Requires customer role.',
          security: authenticatedReadSecurity,
          responses: {
            '200': jsonResponse('Owned customer invitations.', {
              type: 'object',
              required: ['invitations'],
              properties: {
                invitations: { type: 'array', items: ref('AccountInvitation') },
              },
            }, { success: true, data: { invitations: [sampleInvitation] }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/customer/invitations/{id}': {
        get: {
          tags: ['Invitations'],
          operationId: 'getCustomerInvitation',
          summary: 'Get one invitation owned by authenticated customer',
          description: 'Returns a single invitation record if owned by the authenticated customer; returns 404 for unknown or unowned IDs. Requires customer role.',
          security: authenticatedReadSecurity,
          parameters: [pathIdParameter('Invitation ID (invitations.id).')],
          responses: {
            '200': jsonResponse('Owned customer invitation.', {
              type: 'object',
              required: ['invitation'],
              properties: { invitation: ref('AccountInvitation') },
            }, { success: true, data: { invitation: sampleInvitation }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '404': responseRef('NotFound'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/admin/recovery-requests': {
        get: {
          tags: ['Admin'],
          operationId: 'listAdminRecoveryRequests',
          summary: 'List password recovery requests',
          description: 'Returns up to 200 password recovery requests ordered by creation date descending. Requires admin role.',
          security: authenticatedReadSecurity,
          responses: {
            '200': jsonResponse('Recovery requests list.', {
              type: 'object',
              required: ['requests'],
              properties: {
                requests: { type: 'array', items: ref('RecoveryRequest') },
              },
            }, {
              success: true,
              data: {
                requests: [{
                  id: '00000000-0000-4000-8000-000000000061',
                  userId: sampleCustomerUser.id,
                  identifier: 'layan@example.local',
                  status: 'pending',
                  createdAt: '2026-12-24T09:05:00.000Z',
                  verifiedAt: null,
                }],
              },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/admin/customers/{id}/activation-link': {
        post: {
          tags: ['Admin'],
          operationId: 'issueCustomerActivationLink',
          summary: 'Issue fresh activation link for a pending customer',
          description: 'Revokes previous unused activation links and issues a new single-use activation link. Valid only while account status is pending_activation. Requires admin role and recent authentication.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Customer account ID (customers.id).')],
          requestBody: {
            required: false,
            content: jsonContent({ type: 'object', additionalProperties: false }, {}),
          },
          responses: {
            '200': jsonResponse('Activation link issued.', ref('IssuedLinkData')),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '404': responseRef('NotFound'),
            '409': errorResponse('Account is not awaiting activation.', ['ACCOUNT_UNAVAILABLE']),
            '415': responseRef('UnsupportedMediaType'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/admin/customers/{id}/reset-link': {
        post: {
          tags: ['Admin'],
          operationId: 'issueCustomerResetLink',
          summary: 'Issue identity-verified password reset link',
          description: 'Verifies the supplied contact matches the active customer account on the selected channel, records verification metadata, and issues a single-use reset link. Requires admin role and recent authentication.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Customer account ID (customers.id).')],
          requestBody: {
            required: true,
            content: jsonContent(ref('ResetLinkRequest'), {
              verificationNote: 'Identity verified via registered contact channel.',
              verifiedChannel: 'email',
              verifiedContact: 'layan@example.local',
            }),
          },
          responses: {
            '200': jsonResponse('Password reset link issued.', ref('IssuedLinkData')),
            '401': responseRef('Unauthorized'),
            '404': responseRef('NotFound'),
            '409': errorResponse('Account cannot receive a reset link.', ['ACCOUNT_UNAVAILABLE']),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/admin/customers/{id}/suspend': {
        post: adminCustomerActionOperation(
          'suspendAdminCustomer',
          'Suspend a customer account',
          'Sets customer status to suspended, increments auth_version, and revokes active sessions and unconsumed tokens without deleting customer data.',
        ),
      },
      '/api/v1/admin/customers/{id}/disable': {
        post: adminCustomerActionOperation(
          'disableAdminCustomer',
          'Disable a customer account',
          'Sets customer status to disabled, increments auth_version, and revokes active sessions and unconsumed tokens.',
        ),
      },
      '/api/v1/admin/customers/{id}/reactivate': {
        post: adminCustomerActionOperation(
          'reactivateAdminCustomer',
          'Reactivate a suspended or disabled customer account',
          'Restores a suspended or disabled customer account to active (if a password exists) or pending_activation (if no password has been set).',
          { '409': errorResponse('Only suspended or disabled accounts can be reactivated.', ['ACCOUNT_UNAVAILABLE']) },
        ),
      },
      '/api/v1/admin/customers/{id}/revoke-sessions': {
        post: adminCustomerActionOperation(
          'revokeAdminCustomerSessions',
          'Revoke all sessions for a customer account',
          'Increments auth_version and revokes every active session belonging to the customer account.',
        ),
      },
      '/api/v1/templates': {
        get: {
          tags: ['Templates'],
          operationId: 'listPublicTemplates',
          summary: 'List published public templates and active categories',
          description: 'Public read-only endpoint returning only templates with is_published = 1 along with published counts per category.',
          parameters: [
            { name: 'search', in: 'query', required: false, description: 'Case-insensitive search across Arabic/English name, slug, and descriptions.', schema: { type: 'string', maxLength: 120 } },
            { name: 'category', in: 'query', required: false, description: 'Filter by template category ID.', schema: { type: 'string', maxLength: 64 } },
            { name: 'status', in: 'query', required: false, description: 'Filter by readiness status.', schema: { type: 'string', enum: ['ready', 'coming_soon'] } },
            { name: 'featured', in: 'query', required: false, description: 'Filter by featured flag (true or false).', schema: { type: 'boolean' } },
            { name: 'sort', in: 'query', required: false, description: 'Sort order.', schema: { type: 'string', enum: ['sort_order', 'newest', 'updated', 'price_asc', 'price_desc', 'name'], default: 'sort_order' } },
          ],
          responses: {
            '200': jsonResponse('Published templates list and categories.', ref('PublicTemplatesListData'), {
              success: true,
              data: {
                items: [samplePublicTemplate],
                total: 1,
                categories: [{ ...sampleTemplateCategory, count: 1 }],
              },
              meta: sampleMeta,
            }),
            '422': responseRef('ValidationError'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/admin/templates': {
        get: {
          tags: ['Templates'],
          operationId: 'listAdminTemplates',
          summary: 'List templates with search, filters, sorting, and summary metrics',
          description: 'Returns paginated D1 template records, global status/publication counters, and template categories. Requires admin role.',
          security: authenticatedReadSecurity,
          parameters: [
            { name: 'search', in: 'query', required: false, description: 'Case-insensitive search across Arabic/English name, slug, and descriptions.', schema: { type: 'string', maxLength: 120 } },
            { name: 'category', in: 'query', required: false, description: 'Filter by template category ID (e.g. wedding, engagement, graduation).', schema: { type: 'string', maxLength: 64 } },
            { name: 'status', in: 'query', required: false, description: 'Filter by readiness status.', schema: { type: 'string', enum: ['ready', 'coming_soon'] } },
            { name: 'published', in: 'query', required: false, description: 'Filter by website visibility (true or false).', schema: { type: 'boolean' } },
            { name: 'featured', in: 'query', required: false, description: 'Filter by featured flag (true or false).', schema: { type: 'boolean' } },
            { name: 'sort', in: 'query', required: false, description: 'Sort order.', schema: { type: 'string', enum: ['sort_order', 'newest', 'updated', 'price_asc', 'price_desc', 'name'], default: 'sort_order' } },
            { name: 'page', in: 'query', required: false, description: 'Page number (1-indexed).', schema: { type: 'integer', minimum: 1, default: 1 } },
            { name: 'pageSize', in: 'query', required: false, description: 'Items per page (1-100).', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
          ],
          responses: {
            '200': jsonResponse('Paginated templates list and summary.', ref('AdminTemplatesListData'), {
              success: true,
              data: {
                items: [sampleTemplate],
                total: 1,
                page: 1,
                pageSize: 20,
                totalPages: 1,
                summary: { total: 1, ready: 1, comingSoon: 0, published: 1, hidden: 0, featured: 1 },
                categories: [sampleTemplateCategory],
              },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '422': responseRef('ValidationError'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
        post: {
          tags: ['Templates'],
          operationId: 'createAdminTemplate',
          summary: 'Create a new template record in D1',
          description: 'Creates a template supporting link-only, image-only, or link+image modes. Rejects Base64 image data and duplicate slugs. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('TemplateCreateRequest'), {
              nameAr: 'ليالي الشام / زفاف',
              nameEn: 'Damascus Nights / Wedding',
              slug: 'damascus-nights-wedding',
              categoryId: 'wedding',
              descriptionAr: 'تصميم ملكي ناعم لتفاصيل الزفاف.',
              descriptionEn: 'A soft royal design for wedding celebrations.',
              previewImage: '/templates/noor-01.svg',
              demoUrl: '/invite/noor-wedding',
              price: 5341.65,
              currency: 'SYP',
              status: 'ready',
              isPublished: true,
              isFeatured: false,
              sortOrder: 52,
            }),
          },
          responses: {
            '201': jsonResponse('Template created.', {
              type: 'object',
              required: ['template'],
              properties: { template: ref('AdminTemplate') },
            }, { success: true, data: { template: sampleTemplate }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '409': errorResponse('A template with this ID or slug already exists.', ['TEMPLATE_EXISTS']),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/admin/templates/{id}': {
        get: {
          tags: ['Templates'],
          operationId: 'getAdminTemplate',
          summary: 'Get one template by ID',
          description: 'Returns full metadata for a single template including linked customer invitation count. Requires admin role.',
          security: authenticatedReadSecurity,
          parameters: [pathIdParameter('Template ID (templates.id).')],
          responses: {
            '200': jsonResponse('Template details.', {
              type: 'object',
              required: ['template'],
              properties: { template: ref('AdminTemplate') },
            }, { success: true, data: { template: sampleTemplate }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '404': responseRef('NotFound'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
        patch: {
          tags: ['Templates'],
          operationId: 'updateAdminTemplate',
          summary: 'Update template fields, readiness, visibility, preview image, or demo URL',
          description: 'Partially updates an existing template while preserving the requirement that either previewImage or demoUrl remains present. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Template ID (templates.id).')],
          requestBody: {
            required: true,
            content: jsonContent(ref('TemplatePatchRequest'), {
              demoUrl: 'https://invite-wdding.vercel.app/',
              status: 'ready',
              isPublished: true,
            }),
          },
          responses: {
            '200': jsonResponse('Template updated.', {
              type: 'object',
              required: ['template'],
              properties: { template: ref('AdminTemplate') },
            }, { success: true, data: { template: sampleTemplate }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '404': responseRef('NotFound'),
            '409': errorResponse('Updated slug conflicts with another template.', ['TEMPLATE_EXISTS']),
            ...commonAuthMutationErrors,
          },
        },
        delete: {
          tags: ['Templates'],
          operationId: 'deleteAdminTemplate',
          summary: 'Delete an unlinked template safely',
          description: 'Deletes a template only when no customer invitations or orders reference it. Returns 409 TEMPLATE_IN_USE if linked so customer data is never impacted. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Template ID (templates.id).')],
          responses: {
            '200': jsonResponse('Template deleted.', {
              type: 'object',
              required: ['deleted', 'id'],
              properties: {
                deleted: { type: 'boolean', const: true },
                id: { type: 'string' },
              },
            }, { success: true, data: { deleted: true, id: 'template-01' }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '404': responseRef('NotFound'),
            '409': errorResponse('Template is linked to customer records and cannot be deleted; hide it instead.', ['TEMPLATE_IN_USE']),
            '415': responseRef('UnsupportedMediaType'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/admin/templates/bulk-import': {
        post: {
          tags: ['Templates'],
          operationId: 'bulkImportAdminTemplates',
          summary: 'Bulk import templates into D1 without duplicating or overwriting existing records',
          description: 'Validates and imports up to 200 templates per batch. Existing IDs/slugs are skipped without overwriting admin edits when skipExisting is true. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('TemplateBulkImportRequest'), {
              skipExisting: true,
              items: [
                {
                  nameAr: 'إشراقة / خطوبة',
                  nameEn: 'Radiance / Engagement',
                  slug: 'radiance-engagement',
                  categoryId: 'engagement',
                  descriptionAr: 'تصميم خطوبة معاصر.',
                  descriptionEn: 'Contemporary engagement invitation design.',
                  previewImage: '/templates/noor-02.svg',
                  demoUrl: null,
                  price: 4500,
                  currency: 'SYP',
                  status: 'coming_soon',
                  isPublished: false,
                  isFeatured: false,
                  sortOrder: 60,
                },
              ],
            }),
          },
          responses: {
            '200': jsonResponse('Bulk import report.', ref('TemplateBulkImportData'), {
              success: true,
              data: { imported: 1, skipped: 0, failed: 0, errors: [], items: [sampleTemplate] },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/admin/templates/bulk-publish': {
        post: {
          tags: ['Templates'],
          operationId: 'bulkPublishAdminTemplates',
          summary: 'Bulk show or hide selected templates',
          description: 'Updates is_published for up to 200 selected template IDs in one operation without altering readiness status. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('TemplateBulkPublishRequest'), {
              ids: ['template-01', 'template-02'],
              isPublished: true,
            }),
          },
          responses: {
            '200': jsonResponse('Visibility updated for selected templates.', ref('TemplateBulkPublishData'), {
              success: true,
              data: { updated: 2, isPublished: true },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/admin/templates/upload-image': {
        post: {
          tags: ['Templates'],
          operationId: 'uploadAdminTemplateImage',
          summary: 'Upload a template preview image to local Cloudflare R2',
          description: 'Accepts multipart/form-data with a file field (JPG, PNG, or WebP up to 5 MB), verifies magic bytes, stores the image in MEDIA_BUCKET (Local R2), and returns its serving URL. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file'],
                  properties: {
                    file: { type: 'string', format: 'binary', description: 'JPG, PNG, or WebP image file (max 5 MB).' },
                  },
                },
              },
            },
          },
          responses: {
            '201': jsonResponse('Image uploaded to R2.', ref('TemplateUploadData'), {
              success: true,
              data: {
                key: 'templates/00000000-0000-4000-8000-000000000099.webp',
                url: '/api/v1/media/templates/00000000-0000-4000-8000-000000000099.webp',
                contentType: 'image/webp',
                size: 48210,
              },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '413': errorResponse('Uploaded image exceeds the 5 MB limit.', ['IMAGE_TOO_LARGE', 'BODY_TOO_LARGE']),
            '415': errorResponse('Unsupported Content-Type or image MIME type.', ['CONTENT_TYPE_REQUIRED', 'INVALID_IMAGE_FILE']),
            '422': errorResponse('Invalid or empty image payload.', ['INVALID_IMAGE_FILE']),
            '503': errorResponse('Local R2 media bucket is unavailable.', ['MEDIA_UNAVAILABLE']),
          },
        },
      },
      '/api/v1/media/templates/{filename}': {
        get: {
          tags: ['Templates'],
          operationId: 'getTemplateMediaImage',
          summary: 'Serve an uploaded template preview image from local R2',
          description: 'Streams a JPG, PNG, or WebP image previously stored via POST /api/v1/admin/templates/upload-image.',
          parameters: [
            {
              name: 'filename',
              in: 'path',
              required: true,
              description: 'UUID filename with extension (jpg, png, or webp).',
              schema: { type: 'string', pattern: '^[a-f0-9-]{36}\\.(jpg|png|webp)$' },
              example: '00000000-0000-4000-8000-000000000099.webp',
            },
          ],
          responses: {
            '200': {
              description: 'Binary image stream from R2.',
              content: {
                'image/jpeg': { schema: { type: 'string', format: 'binary' } },
                'image/png': { schema: { type: 'string', format: 'binary' } },
                'image/webp': { schema: { type: 'string', format: 'binary' } },
              },
            },
            '404': responseRef('NotFound'),
            '503': errorResponse('Local R2 media bucket is unavailable.', ['MEDIA_UNAVAILABLE']),
          },
        },
      },
      '/api/v1/categories': {
        get: {
          tags: ['Categories'],
          operationId: 'listPublicCategories',
          summary: 'List visible public categories with published template counts',
          description: 'Public read-only endpoint returning visible occasion categories ordered by sortOrder.',
          responses: {
            '200': jsonResponse('Visible categories.', ref('PublicCategoriesListData'), {
              success: true,
              data: { items: [samplePublicCategory], total: 1 },
              meta: sampleMeta,
            }),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/admin/categories': {
        get: {
          tags: ['Categories'],
          operationId: 'listAdminCategories',
          summary: 'List all categories with template counts and summary metrics',
          description: 'Returns all categories (visible and hidden) with search, visibility filter, sorting, and template counts. Requires admin role.',
          security: authenticatedReadSecurity,
          parameters: [
            { name: 'search', in: 'query', required: false, description: 'Search by Arabic/English name, slug, or description.', schema: { type: 'string', maxLength: 120 } },
            { name: 'visible', in: 'query', required: false, description: 'Filter by visibility (true or false).', schema: { type: 'boolean' } },
            { name: 'sort', in: 'query', required: false, description: 'Sort order.', schema: { type: 'string', enum: ['sort_order', 'name', 'templates_desc'], default: 'sort_order' } },
          ],
          responses: {
            '200': jsonResponse('Admin categories list.', ref('AdminCategoriesListData'), {
              success: true,
              data: {
                items: [sampleAdminCategory],
                total: 1,
                summary: { total: 1, visible: 1, hidden: 0, withTemplates: 1 },
              },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '422': responseRef('ValidationError'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
        post: {
          tags: ['Categories'],
          operationId: 'createAdminCategory',
          summary: 'Create a new occasion category',
          description: 'Creates a category record in D1. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          requestBody: {
            required: true,
            content: jsonContent(ref('AdminCategoryCreateRequest'), {
              slug: 'henna',
              nameAr: 'ليلة حناء',
              nameEn: 'Henna Night',
              descriptionAr: 'سهرة تراثية دافئة قبل الزفاف.',
              descriptionEn: 'A warm traditional celebration before the wedding.',
              coverImage: null,
              sortOrder: 9,
              isVisible: true,
            }),
          },
          responses: {
            '201': jsonResponse('Category created.', {
              type: 'object',
              required: ['category'],
              properties: { category: ref('AdminCategory') },
            }, { success: true, data: { category: sampleAdminCategory }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '409': errorResponse('Category ID or slug already exists.', ['CATEGORY_EXISTS']),
            ...commonAuthMutationErrors,
          },
        },
      },
      '/api/v1/admin/categories/{id}': {
        patch: {
          tags: ['Categories'],
          operationId: 'updateAdminCategory',
          summary: 'Update an existing category',
          description: 'Updates category names, descriptions, slug, coverImage, sortOrder, or visibility. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Category ID (template_categories.id).')],
          requestBody: {
            required: true,
            content: jsonContent(ref('AdminCategoryPatchRequest'), {
              descriptionAr: 'بداية العمر معًا.',
              isVisible: true,
              sortOrder: 1,
            }),
          },
          responses: {
            '200': jsonResponse('Category updated.', {
              type: 'object',
              required: ['category'],
              properties: { category: ref('AdminCategory') },
            }, { success: true, data: { category: sampleAdminCategory }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '404': responseRef('NotFound'),
            '409': errorResponse('Updated slug conflicts with another category.', ['CATEGORY_EXISTS']),
            ...commonAuthMutationErrors,
          },
        },
        delete: {
          tags: ['Categories'],
          operationId: 'deleteAdminCategory',
          summary: 'Delete an unused category safely',
          description: 'Deletes a category only when no templates reference it. Returns 409 CATEGORY_IN_USE if templates are linked. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Category ID (template_categories.id).')],
          responses: {
            '200': jsonResponse('Category deleted.', {
              type: 'object',
              required: ['deleted', 'id'],
              properties: {
                deleted: { type: 'boolean', const: true },
                id: { type: 'string' },
              },
            }, { success: true, data: { deleted: true, id: 'henna' }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '404': responseRef('NotFound'),
            '409': errorResponse('Category is linked to existing templates and cannot be deleted; hide it instead.', ['CATEGORY_IN_USE']),
            '415': responseRef('UnsupportedMediaType'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/orders': {
        post: {
          tags: ['Orders'],
          operationId: 'createPublicOrder',
          summary: 'Submit an invitation order from the public create-invitation wizard',
          description: 'Validates and persists a new invitation order directly into local D1 with status pending_review so administrators can inspect and manage it immediately.',
          requestBody: {
            required: true,
            content: jsonContent(ref('PublicOrderCreateRequest'), {
              draftId: 'draft-01',
              templateId: 'design-14',
              templateNameAr: 'بوابة الزمرد',
              templateNameEn: 'Emerald Gate',
              occasionId: 'wedding',
              packageId: 'signature',
              packageNameAr: 'الباقة الفاخرة',
              packageNameEn: 'Signature',
              contact: sampleAdminOrder.contact,
              eventDetails: sampleAdminOrder.eventDetails,
              theme: sampleAdminOrder.theme,
              sections: [],
              features: ['rsvp', 'countdown'],
              media: [],
              pricing: sampleAdminOrder.pricing,
              orderNotes: '',
            }),
          },
          responses: {
            '201': jsonResponse('Invitation order submitted.', {
              type: 'object',
              required: ['order'],
              properties: { order: ref('PublicOrderCreated') },
            }, { success: true, data: { order: samplePublicOrderCreated }, meta: sampleMeta }),
            '413': responseRef('PayloadTooLarge'),
            '415': responseRef('UnsupportedMediaType'),
            '422': responseRef('ValidationError'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/admin/orders': {
        get: {
          tags: ['Orders'],
          operationId: 'listAdminOrders',
          summary: 'List invitation orders with search, filters, sorting, and status counters',
          description: 'Returns paginated D1 invitation orders submitted from the wizard along with global status metrics. Requires admin role.',
          security: authenticatedReadSecurity,
          parameters: [
            { name: 'search', in: 'query', required: false, description: 'Search by order number, contact name/email/phone, event title, host names, template, or venue.', schema: { type: 'string', maxLength: 120 } },
            { name: 'status', in: 'query', required: false, description: 'Filter by workflow status.', schema: { type: 'string', enum: ['draft', 'pending_review', 'awaiting_payment', 'in_progress', 'awaiting_approval', 'completed', 'cancelled'] } },
            { name: 'paymentStatus', in: 'query', required: false, description: 'Filter by payment status.', schema: { type: 'string', enum: ['unpaid', 'partial', 'paid', 'refunded', 'failed'] } },
            { name: 'occasion', in: 'query', required: false, description: 'Filter by occasion category ID.', schema: { type: 'string', maxLength: 64 } },
            { name: 'sort', in: 'query', required: false, description: 'Sort order.', schema: { type: 'string', enum: ['newest', 'oldest', 'total_desc', 'total_asc', 'event_date'], default: 'newest' } },
            { name: 'page', in: 'query', required: false, description: 'Page number (1-indexed).', schema: { type: 'integer', minimum: 1, default: 1 } },
            { name: 'pageSize', in: 'query', required: false, description: 'Items per page (1-100).', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
          ],
          responses: {
            '200': jsonResponse('Paginated orders list and summary.', ref('AdminOrdersListData'), {
              success: true,
              data: {
                items: [sampleAdminOrder],
                total: 1,
                page: 1,
                pageSize: 25,
                totalPages: 1,
                summary: { total: 1, pendingReview: 1, awaitingPayment: 0, inProgress: 0, completed: 0, cancelled: 0 },
              },
              meta: sampleMeta,
            }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '422': responseRef('ValidationError'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
      '/api/v1/admin/orders/{id}': {
        get: {
          tags: ['Orders'],
          operationId: 'getAdminOrder',
          summary: 'Get full details of one invitation order',
          description: 'Returns complete customer contact, event details, customization theme, enabled features, pricing, and status history. Requires admin role.',
          security: authenticatedReadSecurity,
          parameters: [pathIdParameter('Order ID (orders.id).')],
          responses: {
            '200': jsonResponse('Full order record.', {
              type: 'object',
              required: ['order'],
              properties: { order: ref('AdminOrder') },
            }, { success: true, data: { order: sampleAdminOrder }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '404': responseRef('NotFound'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
        patch: {
          tags: ['Orders'],
          operationId: 'updateAdminOrder',
          summary: 'Update order workflow status, payment status, due amount, delivery date, or internal notes',
          description: 'Partially updates an order and appends status transitions to statusHistory. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Order ID (orders.id).')],
          requestBody: {
            required: true,
            content: jsonContent(ref('AdminOrderPatchRequest'), {
              status: 'in_progress',
              paymentStatus: 'paid',
              adminNotes: 'Verified with client on WhatsApp.',
              statusNote: 'Started preparing invitation.',
            }),
          },
          responses: {
            '200': jsonResponse('Updated order record.', {
              type: 'object',
              required: ['order'],
              properties: { order: ref('AdminOrder') },
            }, { success: true, data: { order: sampleAdminOrder }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '404': responseRef('NotFound'),
            ...commonAuthMutationErrors,
          },
        },
        delete: {
          tags: ['Orders'],
          operationId: 'deleteAdminOrder',
          summary: 'Delete an invitation order',
          description: 'Removes an order record from D1. Requires admin role and valid X-Riwaya-CSRF header.',
          security: authenticatedMutationSecurity,
          parameters: [pathIdParameter('Order ID (orders.id).')],
          responses: {
            '200': jsonResponse('Order deleted.', {
              type: 'object',
              required: ['deleted', 'id'],
              properties: {
                deleted: { type: 'boolean', const: true },
                id: { type: 'string' },
              },
            }, { success: true, data: { deleted: true, id: sampleAdminOrder.id }, meta: sampleMeta }),
            '401': responseRef('Unauthorized'),
            '403': responseRef('Forbidden'),
            '404': responseRef('NotFound'),
            '415': responseRef('UnsupportedMediaType'),
            '503': responseRef('ServiceUnavailable'),
          },
        },
      },
    },
    components: {
      securitySchemes: {
        sessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: 'riwaya_session_local',
          description: 'HttpOnly SameSite=Lax local session cookie issued automatically by POST /api/v1/auth/login.',
        },
        csrfToken: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Riwaya-CSRF',
          description: 'Send "1" for public auth mutations (login, forgot-password, token-status, activate, reset-password) and the session csrfToken returned by /api/v1/auth/login or /api/v1/auth/me for authenticated mutations.',
        },
      },
      schemas: {
        ResponseMeta: {
          type: 'object',
          required: ['requestId', 'apiVersion'],
          additionalProperties: false,
          properties: {
            requestId: { type: 'string' },
            apiVersion: { type: 'string', example: 'v1' },
          },
        },
        ErrorPayload: {
          type: 'object',
          required: ['code', 'message'],
          properties: {
            code: { type: 'string' },
            message: { type: 'string' },
            details: {},
          },
        },
        ErrorResponse: {
          type: 'object',
          required: ['success', 'error', 'meta'],
          additionalProperties: false,
          properties: {
            success: { type: 'boolean', const: false },
            error: ref('ErrorPayload'),
            meta: ref('ResponseMeta'),
          },
        },
        HealthData: {
          type: 'object',
          required: ['status', 'service', 'environment'],
          additionalProperties: false,
          properties: {
            status: { type: 'string', const: 'ok' },
            service: { type: 'string', example: SERVICE_NAME },
            environment: { type: 'string', example: 'local' },
          },
        },
        VersionData: {
          type: 'object',
          required: ['service', 'version', 'apiVersion', 'basePath'],
          additionalProperties: false,
          properties: {
            service: { type: 'string', example: SERVICE_NAME },
            version: { type: 'string', example: SERVICE_VERSION },
            apiVersion: { type: 'string', example: 'v1' },
            basePath: { type: 'string', example: API_PREFIX },
          },
        },
        ReadinessCheck: {
          type: 'object',
          required: ['ok', 'latencyMs'],
          additionalProperties: false,
          properties: {
            ok: { type: 'boolean' },
            latencyMs: { type: 'integer', minimum: 0 },
            detail: { type: 'string' },
          },
        },
        ReadinessReport: {
          type: 'object',
          required: ['ready', 'checks'],
          additionalProperties: false,
          properties: {
            ready: { type: 'boolean' },
            checks: {
              type: 'object',
              required: ['worker', 'd1', 'r2'],
              additionalProperties: false,
              properties: {
                worker: ref('ReadinessCheck'),
                d1: ref('ReadinessCheck'),
                r2: ref('ReadinessCheck'),
              },
            },
          },
        },
        AccountRole: {
          type: 'string',
          enum: ['admin', 'customer'],
        },
        AccountStatus: {
          type: 'string',
          enum: ['pending_activation', 'active', 'suspended', 'disabled'],
        },
        AuthUser: {
          type: 'object',
          required: ['id', 'displayName', 'role', 'status', 'email', 'phone', 'language', 'customerId', 'city', 'lastLoginAt', 'createdAt'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            displayName: { type: 'string' },
            role: ref('AccountRole'),
            status: ref('AccountStatus'),
            email: { type: ['string', 'null'], format: 'email' },
            phone: { type: ['string', 'null'] },
            language: { type: 'string', enum: ['ar', 'en'] },
            customerId: { type: ['string', 'null'] },
            city: { type: 'string' },
            lastLoginAt: { type: ['string', 'null'], format: 'date-time' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        AuthResult: {
          type: 'object',
          required: ['user', 'csrfToken'],
          additionalProperties: false,
          properties: {
            user: ref('AuthUser'),
            csrfToken: { type: 'string', description: 'Derived per-session CSRF token to send in X-Riwaya-CSRF header on authenticated mutations.' },
          },
        },
        AuthSession: {
          type: 'object',
          required: ['id', 'createdAt', 'lastUsedAt', 'expiresAt', 'current'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            lastUsedAt: { type: 'string', format: 'date-time' },
            expiresAt: { type: 'string', format: 'date-time' },
            current: { type: 'boolean' },
          },
        },
        AccountInvitation: {
          type: 'object',
          required: ['id', 'customerId', 'title', 'slug', 'status', 'eventDate', 'createdAt'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            customerId: { type: 'string' },
            title: { type: 'string' },
            slug: { type: ['string', 'null'] },
            status: { type: 'string' },
            eventDate: { type: ['string', 'null'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        ManagedCustomerSummary: {
          type: 'object',
          required: ['user', 'internalNotes'],
          additionalProperties: false,
          properties: {
            user: ref('AuthUser'),
            internalNotes: { type: 'string' },
          },
        },
        ManagedCustomer: {
          type: 'object',
          required: ['user', 'internalNotes', 'invitations'],
          additionalProperties: false,
          properties: {
            user: ref('AuthUser'),
            internalNotes: { type: 'string' },
            invitations: { type: 'array', items: ref('AccountInvitation') },
          },
        },
        RecoveryRequest: {
          type: 'object',
          required: ['id', 'userId', 'identifier', 'status', 'createdAt', 'verifiedAt'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            userId: { type: ['string', 'null'] },
            identifier: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'issued', 'closed'] },
            createdAt: { type: 'string', format: 'date-time' },
            verifiedAt: { type: ['string', 'null'], format: 'date-time' },
          },
        },
        IssuedLinkData: {
          type: 'object',
          required: ['link', 'expiresAt'],
          additionalProperties: false,
          properties: {
            link: { type: 'string', format: 'uri', description: 'One-time frontend URL containing the token in its hash fragment; only its SHA-256 hash is persisted in D1.' },
            expiresAt: { type: 'string', format: 'date-time' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['identifier', 'password'],
          additionalProperties: false,
          properties: {
            identifier: { type: 'string', minLength: 1, maxLength: 254, description: 'Email address or phone number.' },
            password: { type: 'string', format: 'password', minLength: 1, maxLength: 4096 },
            remember: { type: 'boolean', default: false },
          },
        },
        ReauthRequest: {
          type: 'object',
          required: ['password'],
          additionalProperties: false,
          properties: {
            password: { type: 'string', format: 'password', minLength: 1, maxLength: 4096 },
          },
        },
        ChangePasswordRequest: {
          type: 'object',
          required: ['currentPassword', 'password'],
          additionalProperties: false,
          properties: {
            currentPassword: { type: 'string', format: 'password', minLength: 1, maxLength: 4096 },
            password: { type: 'string', format: 'password', minLength: 8, maxLength: 1024, description: 'New password (8-1024 characters).' },
          },
        },
        ForgotPasswordRequest: {
          type: 'object',
          required: ['identifier'],
          additionalProperties: false,
          properties: {
            identifier: { type: 'string', minLength: 1, maxLength: 254 },
          },
        },
        TokenStatusRequest: {
          type: 'object',
          required: ['token', 'kind'],
          additionalProperties: false,
          properties: {
            token: { type: 'string', pattern: '^[a-f0-9]{64}$' },
            kind: { type: 'string', enum: ['activation', 'reset'] },
          },
        },
        TokenPasswordRequest: {
          type: 'object',
          required: ['token', 'password'],
          additionalProperties: false,
          properties: {
            token: { type: 'string', pattern: '^[a-f0-9]{64}$' },
            password: { type: 'string', format: 'password', minLength: 8, maxLength: 1024, description: 'Password (8-1024 characters).' },
          },
        },
        CustomerWriteRequest: {
          type: 'object',
          required: ['displayName'],
          additionalProperties: false,
          description: 'At least one of email or phone must be provided.',
          properties: {
            displayName: { type: 'string', minLength: 2, maxLength: 160 },
            email: { type: 'string', maxLength: 254, default: '' },
            phone: { type: 'string', maxLength: 40, default: '' },
            language: { type: 'string', enum: ['ar', 'en'], default: 'ar' },
            city: { type: 'string', maxLength: 140, default: '' },
            internalNotes: { type: 'string', maxLength: 4000, default: '' },
          },
        },
        ResetLinkRequest: {
          type: 'object',
          required: ['verificationNote', 'verifiedChannel', 'verifiedContact'],
          additionalProperties: false,
          properties: {
            verificationNote: { type: 'string', minLength: 10, maxLength: 1000 },
            verifiedChannel: { type: 'string', enum: ['email', 'phone'] },
            verifiedContact: { type: 'string', minLength: 1, maxLength: 254 },
            recoveryRequestId: { type: 'string', maxLength: 100 },
          },
        },
        AccountActionRequest: {
          type: 'object',
          required: ['reason'],
          additionalProperties: false,
          properties: {
            reason: { type: 'string', minLength: 3, maxLength: 500 },
          },
        },
        TemplateCategoryItem: {
          type: 'object',
          required: ['id', 'slug', 'nameAr', 'nameEn', 'sortOrder'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            slug: { type: 'string' },
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            sortOrder: { type: 'integer' },
          },
        },
        AdminTemplate: {
          type: 'object',
          required: [
            'id',
            'nameAr',
            'nameEn',
            'slug',
            'categoryId',
            'categoryNameAr',
            'categoryNameEn',
            'descriptionAr',
            'descriptionEn',
            'previewImage',
            'demoUrl',
            'price',
            'currency',
            'status',
            'isPublished',
            'isFeatured',
            'sortOrder',
            'linkedInvitationsCount',
            'createdAt',
            'updatedAt',
          ],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            slug: { type: 'string' },
            categoryId: { type: 'string' },
            categoryNameAr: { type: 'string' },
            categoryNameEn: { type: 'string' },
            descriptionAr: { type: 'string' },
            descriptionEn: { type: 'string' },
            previewImage: { type: ['string', 'null'] },
            demoUrl: { type: ['string', 'null'] },
            price: { type: ['number', 'null'] },
            currency: { type: 'string', example: 'SYP' },
            status: { type: 'string', enum: ['ready', 'coming_soon'] },
            isPublished: { type: 'boolean' },
            isFeatured: { type: 'boolean' },
            sortOrder: { type: 'integer' },
            linkedInvitationsCount: { type: 'integer', minimum: 0 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        AdminTemplateSummary: {
          type: 'object',
          required: ['total', 'ready', 'comingSoon', 'published', 'hidden', 'featured'],
          additionalProperties: false,
          properties: {
            total: { type: 'integer', minimum: 0 },
            ready: { type: 'integer', minimum: 0 },
            comingSoon: { type: 'integer', minimum: 0 },
            published: { type: 'integer', minimum: 0 },
            hidden: { type: 'integer', minimum: 0 },
            featured: { type: 'integer', minimum: 0 },
          },
        },
        PublicTemplateCategory: {
          type: 'object',
          required: ['id', 'slug', 'nameAr', 'nameEn', 'sortOrder', 'count'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            slug: { type: 'string' },
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            sortOrder: { type: 'integer' },
            count: { type: 'integer', minimum: 0 },
          },
        },
        PublicTemplate: {
          type: 'object',
          required: [
            'id',
            'nameAr',
            'nameEn',
            'slug',
            'categoryId',
            'categoryNameAr',
            'categoryNameEn',
            'descriptionAr',
            'descriptionEn',
            'previewImage',
            'demoUrl',
            'price',
            'currency',
            'status',
            'isFeatured',
            'sortOrder',
          ],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            slug: { type: 'string' },
            categoryId: { type: 'string' },
            categoryNameAr: { type: 'string' },
            categoryNameEn: { type: 'string' },
            descriptionAr: { type: 'string' },
            descriptionEn: { type: 'string' },
            previewImage: { type: ['string', 'null'] },
            demoUrl: { type: ['string', 'null'] },
            price: { type: ['number', 'null'] },
            currency: { type: 'string', example: 'SYP' },
            status: { type: 'string', enum: ['ready', 'coming_soon'] },
            isFeatured: { type: 'boolean' },
            sortOrder: { type: 'integer' },
          },
        },
        PublicTemplatesListData: {
          type: 'object',
          required: ['items', 'total', 'categories'],
          additionalProperties: false,
          properties: {
            items: { type: 'array', items: ref('PublicTemplate') },
            total: { type: 'integer', minimum: 0 },
            categories: { type: 'array', items: ref('PublicTemplateCategory') },
          },
        },
        AdminTemplatesListData: {
          type: 'object',
          required: ['items', 'total', 'page', 'pageSize', 'totalPages', 'summary', 'categories'],
          additionalProperties: false,
          properties: {
            items: { type: 'array', items: ref('AdminTemplate') },
            total: { type: 'integer', minimum: 0 },
            page: { type: 'integer', minimum: 1 },
            pageSize: { type: 'integer', minimum: 1 },
            totalPages: { type: 'integer', minimum: 1 },
            summary: ref('AdminTemplateSummary'),
            categories: { type: 'array', items: ref('TemplateCategoryItem') },
          },
        },
        TemplateCreateRequest: {
          type: 'object',
          required: ['nameAr', 'nameEn', 'slug', 'categoryId'],
          additionalProperties: false,
          description: 'At least one of previewImage or demoUrl must be provided. Base64 data URIs are rejected.',
          properties: {
            id: { type: 'string', minLength: 2, maxLength: 100 },
            nameAr: { type: 'string', minLength: 1, maxLength: 160 },
            nameEn: { type: 'string', minLength: 1, maxLength: 160 },
            slug: { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', minLength: 2, maxLength: 120 },
            categoryId: { type: 'string', minLength: 1, maxLength: 64 },
            descriptionAr: { type: 'string', maxLength: 2000, default: '' },
            descriptionEn: { type: 'string', maxLength: 2000, default: '' },
            previewImage: { type: ['string', 'null'], maxLength: 500 },
            demoUrl: { type: ['string', 'null'], maxLength: 500 },
            price: { type: ['number', 'null'], minimum: 0 },
            currency: { type: 'string', default: 'SYP' },
            status: { type: 'string', enum: ['ready', 'coming_soon'], default: 'coming_soon' },
            isPublished: { type: 'boolean', default: false },
            isFeatured: { type: 'boolean', default: false },
            sortOrder: { type: 'integer', minimum: 0, default: 0 },
          },
        },
        TemplatePatchRequest: {
          type: 'object',
          additionalProperties: false,
          description: 'At least one field must be provided. After applying updates, either previewImage or demoUrl must remain set.',
          properties: {
            nameAr: { type: 'string', minLength: 1, maxLength: 160 },
            nameEn: { type: 'string', minLength: 1, maxLength: 160 },
            slug: { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', minLength: 2, maxLength: 120 },
            categoryId: { type: 'string', minLength: 1, maxLength: 64 },
            descriptionAr: { type: 'string', maxLength: 2000 },
            descriptionEn: { type: 'string', maxLength: 2000 },
            previewImage: { type: ['string', 'null'], maxLength: 500 },
            demoUrl: { type: ['string', 'null'], maxLength: 500 },
            price: { type: ['number', 'null'], minimum: 0 },
            currency: { type: 'string' },
            status: { type: 'string', enum: ['ready', 'coming_soon'] },
            isPublished: { type: 'boolean' },
            isFeatured: { type: 'boolean' },
            sortOrder: { type: 'integer', minimum: 0 },
          },
        },
        TemplateBulkImportRequest: {
          type: 'object',
          required: ['items'],
          additionalProperties: false,
          properties: {
            items: { type: 'array', minItems: 1, maxItems: 200, items: ref('TemplateCreateRequest') },
            skipExisting: { type: 'boolean', default: true },
          },
        },
        TemplateBulkImportError: {
          type: 'object',
          required: ['index', 'slug', 'code', 'message'],
          additionalProperties: false,
          properties: {
            index: { type: 'integer', minimum: 0 },
            slug: { type: 'string' },
            code: { type: 'string' },
            message: { type: 'string' },
          },
        },
        TemplateBulkImportData: {
          type: 'object',
          required: ['imported', 'skipped', 'failed', 'errors', 'items'],
          additionalProperties: false,
          properties: {
            imported: { type: 'integer', minimum: 0 },
            skipped: { type: 'integer', minimum: 0 },
            failed: { type: 'integer', minimum: 0 },
            errors: { type: 'array', items: ref('TemplateBulkImportError') },
            items: { type: 'array', items: ref('AdminTemplate') },
          },
        },
        TemplateBulkPublishRequest: {
          type: 'object',
          required: ['ids', 'isPublished'],
          additionalProperties: false,
          properties: {
            ids: { type: 'array', minItems: 1, maxItems: 200, items: { type: 'string' } },
            isPublished: { type: 'boolean' },
          },
        },
        TemplateBulkPublishData: {
          type: 'object',
          required: ['updated', 'isPublished'],
          additionalProperties: false,
          properties: {
            updated: { type: 'integer', minimum: 0 },
            isPublished: { type: 'boolean' },
          },
        },
        TemplateUploadData: {
          type: 'object',
          required: ['key', 'url', 'contentType', 'size'],
          additionalProperties: false,
          properties: {
            key: { type: 'string' },
            url: { type: 'string' },
            contentType: { type: 'string', enum: ['image/jpeg', 'image/png', 'image/webp'] },
            size: { type: 'integer', minimum: 1 },
          },
        },
        PublicCategory: {
          type: 'object',
          required: ['id', 'slug', 'nameAr', 'nameEn', 'descriptionAr', 'descriptionEn', 'coverImage', 'sortOrder', 'publishedTemplatesCount'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            slug: { type: 'string' },
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            descriptionAr: { type: 'string' },
            descriptionEn: { type: 'string' },
            coverImage: { type: ['string', 'null'] },
            sortOrder: { type: 'integer' },
            publishedTemplatesCount: { type: 'integer', minimum: 0 },
          },
        },
        AdminCategory: {
          type: 'object',
          required: ['id', 'slug', 'nameAr', 'nameEn', 'descriptionAr', 'descriptionEn', 'coverImage', 'sortOrder', 'publishedTemplatesCount', 'isVisible', 'templatesCount', 'createdAt', 'updatedAt'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            slug: { type: 'string' },
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            descriptionAr: { type: 'string' },
            descriptionEn: { type: 'string' },
            coverImage: { type: ['string', 'null'] },
            sortOrder: { type: 'integer' },
            publishedTemplatesCount: { type: 'integer', minimum: 0 },
            isVisible: { type: 'boolean' },
            templatesCount: { type: 'integer', minimum: 0 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        PublicCategoriesListData: {
          type: 'object',
          required: ['items', 'total'],
          additionalProperties: false,
          properties: {
            items: { type: 'array', items: ref('PublicCategory') },
            total: { type: 'integer', minimum: 0 },
          },
        },
        AdminCategoriesSummary: {
          type: 'object',
          required: ['total', 'visible', 'hidden', 'withTemplates'],
          additionalProperties: false,
          properties: {
            total: { type: 'integer', minimum: 0 },
            visible: { type: 'integer', minimum: 0 },
            hidden: { type: 'integer', minimum: 0 },
            withTemplates: { type: 'integer', minimum: 0 },
          },
        },
        AdminCategoriesListData: {
          type: 'object',
          required: ['items', 'total', 'summary'],
          additionalProperties: false,
          properties: {
            items: { type: 'array', items: ref('AdminCategory') },
            total: { type: 'integer', minimum: 0 },
            summary: ref('AdminCategoriesSummary'),
          },
        },
        AdminCategoryCreateRequest: {
          type: 'object',
          required: ['slug', 'nameAr', 'nameEn'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            slug: { type: 'string' },
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            descriptionAr: { type: 'string' },
            descriptionEn: { type: 'string' },
            coverImage: { type: ['string', 'null'] },
            sortOrder: { type: 'integer', minimum: 0 },
            isVisible: { type: 'boolean' },
          },
        },
        AdminCategoryPatchRequest: {
          type: 'object',
          additionalProperties: false,
          properties: {
            slug: { type: 'string' },
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            descriptionAr: { type: 'string' },
            descriptionEn: { type: 'string' },
            coverImage: { type: ['string', 'null'] },
            sortOrder: { type: 'integer', minimum: 0 },
            isVisible: { type: 'boolean' },
          },
        },
        PublicOrderCreateRequest: {
          type: 'object',
          required: ['templateId', 'templateNameAr', 'templateNameEn', 'occasionId', 'packageId', 'packageNameAr', 'packageNameEn', 'contact', 'eventDetails', 'theme', 'pricing'],
          additionalProperties: false,
          properties: {
            draftId: { type: 'string' },
            templateId: { type: 'string' },
            templateNameAr: { type: 'string' },
            templateNameEn: { type: 'string' },
            occasionId: { type: 'string' },
            packageId: { type: 'string' },
            packageNameAr: { type: 'string' },
            packageNameEn: { type: 'string' },
            contact: {
              type: 'object',
              required: ['fullName', 'email', 'phone'],
              properties: {
                fullName: { type: 'string' },
                email: { type: 'string', format: 'email' },
                phone: { type: 'string' },
              },
            },
            eventDetails: { type: 'object' },
            theme: { type: 'object' },
            sections: { type: 'array', items: { type: 'object' } },
            features: { type: 'array', items: { type: 'string' } },
            media: { type: 'array', items: { type: 'object' } },
            pricing: { type: 'object' },
            orderNotes: { type: 'string' },
          },
        },
        PublicOrderCreated: {
          type: 'object',
          required: ['id', 'orderNumber', 'customerId', 'status', 'total', 'currency', 'createdAt'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            orderNumber: { type: 'string' },
            customerId: { type: ['string', 'null'] },
            status: { type: 'string', enum: ['draft', 'pending_review', 'awaiting_payment', 'in_progress', 'awaiting_approval', 'completed', 'cancelled'] },
            total: { type: 'number', minimum: 0 },
            currency: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        AdminOrder: {
          type: 'object',
          required: ['id', 'orderNumber', 'customerId', 'templateId', 'templateNameAr', 'templateNameEn', 'occasionId', 'packageId', 'packageNameAr', 'packageNameEn', 'status', 'paymentStatus', 'currency', 'subtotal', 'total', 'dueAmount', 'contact', 'eventDetails', 'theme', 'sections', 'features', 'media', 'pricing', 'orderNotes', 'adminNotes', 'deliveryDate', 'statusHistory', 'createdAt', 'updatedAt'],
          additionalProperties: false,
          properties: {
            id: { type: 'string' },
            orderNumber: { type: 'string' },
            customerId: { type: ['string', 'null'] },
            draftId: { type: ['string', 'null'] },
            templateId: { type: 'string' },
            templateNameAr: { type: 'string' },
            templateNameEn: { type: 'string' },
            occasionId: { type: 'string' },
            packageId: { type: 'string' },
            packageNameAr: { type: 'string' },
            packageNameEn: { type: 'string' },
            status: { type: 'string', enum: ['draft', 'pending_review', 'awaiting_payment', 'in_progress', 'awaiting_approval', 'completed', 'cancelled'] },
            paymentStatus: { type: 'string', enum: ['unpaid', 'partial', 'paid', 'refunded', 'failed'] },
            currency: { type: 'string' },
            subtotal: { type: 'number', minimum: 0 },
            total: { type: 'number', minimum: 0 },
            dueAmount: { type: 'number', minimum: 0 },
            contact: { type: 'object' },
            eventDetails: { type: 'object' },
            theme: { type: 'object' },
            sections: { type: 'array', items: { type: 'object' } },
            features: { type: 'array', items: { type: 'string' } },
            media: { type: 'array', items: { type: 'object' } },
            pricing: { type: 'object' },
            orderNotes: { type: 'string' },
            adminNotes: { type: 'string' },
            deliveryDate: { type: ['string', 'null'] },
            statusHistory: { type: 'array', items: { type: 'object' } },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        AdminOrdersSummary: {
          type: 'object',
          required: ['total', 'pendingReview', 'awaitingPayment', 'inProgress', 'completed', 'cancelled'],
          additionalProperties: false,
          properties: {
            total: { type: 'integer', minimum: 0 },
            pendingReview: { type: 'integer', minimum: 0 },
            awaitingPayment: { type: 'integer', minimum: 0 },
            inProgress: { type: 'integer', minimum: 0 },
            completed: { type: 'integer', minimum: 0 },
            cancelled: { type: 'integer', minimum: 0 },
          },
        },
        AdminOrdersListData: {
          type: 'object',
          required: ['items', 'total', 'page', 'pageSize', 'totalPages', 'summary'],
          additionalProperties: false,
          properties: {
            items: { type: 'array', items: ref('AdminOrder') },
            total: { type: 'integer', minimum: 0 },
            page: { type: 'integer', minimum: 1 },
            pageSize: { type: 'integer', minimum: 1 },
            totalPages: { type: 'integer', minimum: 1 },
            summary: ref('AdminOrdersSummary'),
          },
        },
        AdminOrderPatchRequest: {
          type: 'object',
          additionalProperties: false,
          properties: {
            status: { type: 'string', enum: ['draft', 'pending_review', 'awaiting_payment', 'in_progress', 'awaiting_approval', 'completed', 'cancelled'] },
            paymentStatus: { type: 'string', enum: ['unpaid', 'partial', 'paid', 'refunded', 'failed'] },
            dueAmount: { type: 'number', minimum: 0 },
            deliveryDate: { type: ['string', 'null'] },
            adminNotes: { type: 'string' },
            statusNote: { type: 'string' },
          },
        },
      },
      responses: {
        BadRequest: errorResponse('Invalid token or malformed request.', ['TOKEN_INVALID']),
        Unauthorized: errorResponse('Authentication required or invalid credentials.', ['AUTHENTICATION_REQUIRED', 'LOGIN_INVALID']),
        Forbidden: errorResponse('Origin, CSRF, role, recent-auth, or account-state check failed.', ['ORIGIN_REJECTED', 'CSRF_REJECTED', 'FORBIDDEN', 'RECENT_AUTH_REQUIRED', 'ACCOUNT_UNAVAILABLE']),
        NotFound: errorResponse('Requested resource or route was not found.', ['NOT_FOUND']),
        Conflict: errorResponse('Resource conflict or token already consumed.', ['TOKEN_USED', 'IDENTIFIER_EXISTS', 'ACCOUNT_UNAVAILABLE', 'ACCOUNT_CHANGED']),
        Gone: errorResponse('One-time account link has expired.', ['TOKEN_EXPIRED']),
        PayloadTooLarge: errorResponse('Request body exceeds the 32 KB limit.', ['BODY_TOO_LARGE']),
        UnsupportedMediaType: errorResponse('Content-Type must be application/json.', ['CONTENT_TYPE_REQUIRED']),
        ValidationError: errorResponse('Request body validation or policy check failed.', ['VALIDATION_ERROR', 'IDENTIFIER_INVALID', 'IDENTITY_VERIFICATION_REQUIRED', 'PASSWORD_POLICY', 'PASSWORD_WEAK', 'INVALID_CATEGORY', 'MEDIA_OR_DEMO_REQUIRED', 'BASE64_NOT_ALLOWED', 'INVALID_IMAGE_FILE']),
        RateLimited: errorResponse('Too many attempts; inspect Retry-After header.', ['RATE_LIMITED']),
        ServiceUnavailable: errorResponse('Local database, binding, or auth runtime configuration unavailable.', ['DATABASE_UNAVAILABLE', 'AUTH_CONFIG', 'PASSWORD_PROVIDER_UNAVAILABLE', 'SERVICE_NOT_READY']),
      },
    },
  }
}
