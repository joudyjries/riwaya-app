import { createInterface } from 'node:readline/promises'
import process, { stdin, stdout } from 'node:process'
import path from 'node:path'
import { getPlatformProxy } from 'wrangler'
import { createPasswordProvider } from '../apps/api/src/modules/auth/password'
import { normalizeIdentifier } from '../apps/api/src/modules/auth/schemas'
import { nowIso } from '../apps/api/src/modules/auth/tokens'
import type { D1DatabaseBinding } from '../apps/api/src/types/env'

function readSecret(prompt: string): Promise<string> {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error('Use an interactive terminal. Password input through arguments or environment variables is disabled.')
  }
  stdout.write(prompt)
  stdin.setRawMode(true)
  stdin.resume()
  stdin.setEncoding('utf8')
  return new Promise((resolve, reject) => {
    let value = ''
    const cleanup = () => {
      stdin.off('data', handle)
      stdin.setRawMode(false)
      stdin.pause()
      stdout.write('\n')
    }
    const handle = (chunk: string) => {
      for (const char of chunk) {
        if (char === '\u0003') {
          cleanup()
          reject(new Error('Cancelled.'))
          return
        }
        if (char === '\r' || char === '\n') {
          cleanup()
          resolve(value)
          return
        }
        if (char === '\u007f' || char === '\b') {
          value = Array.from(value).slice(0, -1).join('')
        } else if (char >= ' ') {
          value += char
        }
      }
    }
    stdin.on('data', handle)
  })
}

if (process.argv.slice(2).length) {
  throw new Error('This command accepts no arguments and only targets local D1.')
}

const proxy = await getPlatformProxy<{ DB: D1DatabaseBinding }>({
  configPath: path.resolve('apps/api/wrangler.jsonc'),
  persist: { path: path.resolve('apps/api/.wrangler/state/v3') },
})

try {
  const db = proxy.env.DB
  const admins = (await db.prepare("SELECT id, display_name, email FROM users WHERE role = 'admin' AND status = 'active' ORDER BY created_at ASC").all<{ id: string; display_name: string; email: string | null }>()).results
  if (admins.length === 0) {
    throw new Error('No active local administrator found. Run npm.cmd run auth:bootstrap-admin:local instead.')
  }

  const defaultEmail = admins[0].email ?? ''
  const reader = createInterface({ input: stdin, output: stdout })
  const promptLabel = defaultEmail ? `Administrator email [${defaultEmail}]: ` : 'Administrator email: '
  const enteredEmail = (await reader.question(promptLabel)).trim()
  reader.close()

  const targetEmail = normalizeIdentifier(enteredEmail || defaultEmail)
  const targetAdmin = admins.find((row) => row.email?.toLowerCase() === targetEmail.toLowerCase())
  if (!targetAdmin) {
    throw new Error(`No active local administrator matches ${targetEmail}.`)
  }

  const password = await readSecret('New password (8+ characters, hidden): ')
  const confirmation = await readSecret('Confirm new password (hidden): ')
  if (password !== confirmation) {
    throw new Error('Passwords do not match.')
  }

  const encoded = await createPasswordProvider().hash(password)
  const now = nowIso()
  await db.batch([
    db.prepare("UPDATE users SET password_hash = ?, auth_version = auth_version + 1, updated_at = ? WHERE id = ? AND role = 'admin'").bind(encoded, now, targetAdmin.id),
    db.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').bind(now, targetAdmin.id),
  ])

  console.log(`Local administrator password updated for: ${targetEmail}`)
  console.log('Sign in at: http://127.0.0.1:5160/login')
} finally {
  await proxy.dispose()
}
