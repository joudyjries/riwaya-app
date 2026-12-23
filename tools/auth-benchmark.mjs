import { build } from 'esbuild'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { performance } from 'node:perf_hooks'

const output = await build({ stdin: { contents: `import { passwordProvider } from './apps/api/src/modules/auth/password'; export default { async fetch() { const password = 'Local runtime benchmark phrase 42'; const encoded = await passwordProvider.hash(password); return Response.json({ algorithm: 'PBKDF2-HMAC-SHA256', iterations: 600000, version: 1, verified: await passwordProvider.verify(password, encoded), rejectsInvalid: !await passwordProvider.verify(password + 'x', encoded) }); } }`, resolveDir: process.cwd(), sourcefile: 'benchmark.ts', loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'browser', external: ['node:crypto'], tsconfig: 'apps/api/tsconfig.json' })
const runtime = new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'benchmark', modules: [{ type: 'ESModule', path: 'benchmark.js', contents: output.outputFiles[0].text }], compatibilityDate: '2025-10-01', compatibilityFlags: ['nodejs_compat'] }] }))
try {
  await runtime.ready
  for (let sample = 0; sample < 3; sample++) {
    const start = performance.now(), response = await runtime.dispatchFetch('http://localhost/benchmark')
    const result = await response.text()
    console.log(JSON.stringify({ sample: sample + 1, status: response.status, roundTripMs: Math.round((performance.now() - start) * 100) / 100, result }))
    if (!response.ok) process.exitCode = 1
  }
} finally { await runtime.dispose() }
