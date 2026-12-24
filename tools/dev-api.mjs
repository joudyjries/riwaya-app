import { spawn } from 'node:child_process'
import path from 'node:path'

const apiBaseUrl = 'http://127.0.0.1:8787'
const lines = [
  '',
  'RIWAYA Local Backend (Hono + Cloudflare Workers + D1)',
  `  API Base:       ${apiBaseUrl}/api/v1`,
  `  Health Check:   ${apiBaseUrl}/api/v1/health`,
  `  Swagger UI:     ${apiBaseUrl}/docs`,
  `  OpenAPI JSON:   ${apiBaseUrl}/openapi.json`,
  `  Local Explorer: ${apiBaseUrl}/cdn-cgi/local/explorer`,
  '  D1 State Path:  apps/api/.wrangler/state/v3',
  '',
]
console.log(lines.join('\n'))

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const child = spawn(npmCommand, ['run', 'dev'], {
  cwd: path.resolve('apps/api'),
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

child.on('exit', (code) => {
  process.exitCode = code ?? 0
})
process.on('SIGINT', () => child.kill('SIGINT'))
process.on('SIGTERM', () => child.kill('SIGTERM'))
