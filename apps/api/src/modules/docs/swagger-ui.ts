import { swaggerUI } from '@hono/swagger-ui'

import type { ApiEnv } from '@/types/env'

export function createSwaggerMiddleware() {
  return swaggerUI<ApiEnv>({
    url: '/openapi.json',
    title: 'RIWAYA API — Local Swagger UI',
    version: '5.20.1',
    manuallySwaggerUIHtml: (asset) => `
      <style>
        body { margin: 0; background: #f8f4fa; color: #241230; font-family: system-ui, -apple-system, sans-serif; }
        .riwaya-docs-banner {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 24px;
          background: #241230;
          color: #fff7ea;
          border-bottom: 2px solid #b9985e;
        }
        .riwaya-docs-brand { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
        .riwaya-docs-brand strong { color: #f4d9a4; letter-spacing: 0.12em; font-size: 15px; }
        .riwaya-docs-brand span { color: #e4d6ed; font-size: 13px; }
        .riwaya-docs-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
        .riwaya-docs-link {
          display: inline-flex;
          align-items: center;
          padding: 6px 12px;
          border-radius: 999px;
          border: 1px solid rgba(244, 217, 164, 0.35);
          background: rgba(65, 39, 79, 0.72);
          color: #fceac7;
          font-size: 12px;
          text-decoration: none;
        }
        .riwaya-docs-link:hover { background: rgba(115, 84, 129, 0.85); }
        .riwaya-docs-status {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          border-radius: 999px;
          border: 1px solid rgba(244, 217, 164, 0.5);
          background: rgba(81, 54, 95, 0.85);
          color: #fff7ea;
          font-size: 12px;
        }
        .swagger-ui .topbar { display: none; }
      </style>
      <header class="riwaya-docs-banner">
        <div class="riwaya-docs-brand">
          <strong>RIWAYA API</strong>
          <span>Local OpenAPI 3.1 · Real Session Cookie + CSRF</span>
        </div>
        <div class="riwaya-docs-tools">
          <a class="riwaya-docs-link" href="/openapi.json" target="_blank" rel="noopener noreferrer">OpenAPI JSON</a>
          <a class="riwaya-docs-link" href="/cdn-cgi/local/explorer" target="_blank" rel="noopener noreferrer">D1 Local Explorer</a>
          <div id="riwaya-session-status" class="riwaya-docs-status">Session: Checking...</div>
        </div>
      </header>
      <div id="swagger-ui"></div>
      ${asset.css.map((url) => `<link rel="stylesheet" href="${url}" />`).join('')}
      ${asset.js.map((url) => `<script src="${url}" crossorigin="anonymous"></script>`).join('')}
      <script src="/docs/init.js"></script>
    `,
  })
}

export function renderSwaggerInitScript(): string {
  return `(function () {
  var publicAuthPaths = [
    '/api/v1/auth/login',
    '/api/v1/auth/activate',
    '/api/v1/auth/reset-password',
    '/api/v1/auth/forgot-password',
    '/api/v1/auth/token-status'
  ];
  var activeCsrfToken = '';
  var ui = null;
  var statusEl = document.getElementById('riwaya-session-status');

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function syncCsrf(token, user) {
    activeCsrfToken = token || '';
    if (ui) {
      if (activeCsrfToken) {
        ui.preauthorizeApiKey('csrfToken', activeCsrfToken);
      } else if (ui.authActions && typeof ui.authActions.logout === 'function') {
        ui.authActions.logout(['csrfToken']);
      }
    }
    if (user && user.displayName) {
      setStatus('Signed in: ' + user.displayName + ' (' + user.role + ') · CSRF synced');
    } else if (!activeCsrfToken) {
      setStatus('Not signed in · Use POST /api/v1/auth/login');
    }
  }

  function extractPathname(rawUrl) {
    try {
      return new URL(rawUrl, window.location.origin).pathname;
    } catch (error) {
      return '';
    }
  }

  function getHeaderKey(headers, targetName) {
    var lower = targetName.toLowerCase();
    var keys = Object.keys(headers || {});
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === lower) return keys[i];
    }
    return null;
  }

  ui = window.SwaggerUIBundle({
    url: '/openapi.json',
    dom_id: '#swagger-ui',
    deepLinking: true,
    displayRequestDuration: true,
    filter: true,
    tryItOutEnabled: true,
    withCredentials: true,
    validatorUrl: null,
    presets: [
      window.SwaggerUIBundle.presets.apis
    ],
    layout: 'BaseLayout',
    requestInterceptor: function (req) {
      req.credentials = 'include';
      var method = String(req.method || 'GET').toUpperCase();
      var pathname = extractPathname(req.url);
      if (pathname.indexOf('/api/v1/') === 0 && method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
        req.headers = req.headers || {};
        if (pathname !== '/api/v1/admin/templates/upload-image' && !getHeaderKey(req.headers, 'Content-Type')) {
          req.headers['Content-Type'] = 'application/json';
        }
        var csrfKey = getHeaderKey(req.headers, 'X-Riwaya-CSRF');
        var csrfValue = csrfKey ? req.headers[csrfKey] : '';
        if (publicAuthPaths.indexOf(pathname) !== -1) {
          if (!csrfKey || (activeCsrfToken && csrfValue === activeCsrfToken)) {
            req.headers[csrfKey || 'X-Riwaya-CSRF'] = '1';
          }
        } else if (!csrfKey && activeCsrfToken) {
          req.headers['X-Riwaya-CSRF'] = activeCsrfToken;
        }
      }
      return req;
    },
    responseInterceptor: function (res) {
      var pathname = extractPathname(res.url);
      if (res.status >= 200 && res.status < 300) {
        if (pathname === '/api/v1/auth/logout' || pathname === '/api/v1/auth/logout-all') {
          syncCsrf('', null);
          return res;
        }
        try {
          var payload = typeof res.text === 'string' && res.text ? JSON.parse(res.text) : res.body;
          if (payload && payload.success && payload.data) {
            if (payload.data.csrfToken) {
              syncCsrf(payload.data.csrfToken, payload.data.user);
            } else if (payload.data.revoked && payload.data.current) {
              syncCsrf('', null);
            }
          }
        } catch (error) {
          return res;
        }
      }
      return res;
    }
  });

  fetch('/api/v1/auth/me', { credentials: 'include' })
    .then(function (response) {
      if (!response.ok) {
        syncCsrf('', null);
        return null;
      }
      return response.json();
    })
    .then(function (payload) {
      if (payload && payload.success && payload.data && payload.data.csrfToken) {
        syncCsrf(payload.data.csrfToken, payload.data.user);
      }
    })
    .catch(function () {
      syncCsrf('', null);
    });
})();
`
}
