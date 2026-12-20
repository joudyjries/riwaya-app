import { spawn } from 'node:child_process'

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const children = [
  spawn(npmCommand, ['run', 'dev:web'], { stdio: 'inherit', shell: process.platform === 'win32' }),
  spawn(npmCommand, ['run', 'dev:api'], { stdio: 'inherit', shell: process.platform === 'win32' }),
]

function stopAll(code = 0) {
  for (const child of children) child.kill('SIGINT')
  process.exitCode = code
}

for (const child of children) child.on('exit', (code) => { if (code && code !== 0) stopAll(code) })
process.on('SIGINT', () => stopAll(0))
process.on('SIGTERM', () => stopAll(0))
