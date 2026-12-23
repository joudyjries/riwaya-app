import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import path from 'node:path'
import { getPlatformProxy } from 'wrangler'
import { bootstrapLocalAdmin } from '../apps/api/src/modules/auth/bootstrap'
import type { D1DatabaseBinding } from '../apps/api/src/types/env'

function readSecret(prompt: string): Promise<string> {
  if (!stdin.isTTY || !stdout.isTTY) throw new Error('Use an interactive terminal. Password input through arguments or environment variables is disabled.')
  stdout.write(prompt); stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8')
  return new Promise((resolve, reject) => {
    let value = ''
    const cleanup = () => { stdin.off('data', handle); stdin.setRawMode(false); stdin.pause(); stdout.write('\n') }
    const handle = (chunk: string) => { for (const char of chunk) { if (char === '\u0003') { cleanup(); reject(new Error('Cancelled.')); return } if (char === '\r' || char === '\n') { cleanup(); resolve(value); return } if (char === '\u007f' || char === '\b') value = Array.from(value).slice(0, -1).join(''); else if (char >= ' ') value += char } }
    stdin.on('data', handle)
  })
}
if (process.argv.slice(2).length) throw new Error('This command accepts no arguments and only targets local D1.')
const reader = createInterface({ input: stdin, output: stdout })
const displayName = await reader.question('Administrator full name: '), email = await reader.question('Administrator email: ')
reader.close()
const password = await readSecret('Password (15+ characters, hidden): '), confirmation = await readSecret('Confirm password (hidden): ')
if (password !== confirmation) throw new Error('Passwords do not match.')
const proxy = await getPlatformProxy<{ DB: D1DatabaseBinding }>({ configPath: path.resolve('apps/api/wrangler.jsonc'), persist: { path: path.resolve('apps/api/.wrangler/state/v3') } })
try { const result = await bootstrapLocalAdmin(proxy.env.DB, displayName, email, password); console.log(`Local administrator created: ${result.email}. Sign in at http://127.0.0.1:5160/login`) } finally { await proxy.dispose() }
