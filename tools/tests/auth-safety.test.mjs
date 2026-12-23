import assert from 'node:assert/strict'
import test from 'node:test'
import { loginFormSchema, passwordFormSchema, safeReturnPath } from '../../src/features/auth/auth-schemas.ts'
test('return routes remain on the authorized local role scope', () => {
  for (const value of ['https://untrusted.test', '//untrusted.test', '/\\untrusted.test', '/dashboard\nanything', 'javascript:alert(1)', '/admin/customers', '/dashboard-other', null, { from: '/dashboard' }]) assert.equal(safeReturnPath(value, 'customer'), '/dashboard')
  assert.equal(safeReturnPath('/dashboard/invitations/owned?q=one', 'customer'), '/dashboard/invitations/owned?q=one')
  assert.equal(safeReturnPath('/admin/customers?search=one', 'admin'), '/admin/customers?search=one')
  assert.equal(safeReturnPath('/dashboard', 'admin'), '/admin/dashboard')
})
test('password forms support long Unicode passphrases without truncation and require matching confirmation', () => {
  for (const password of ['هذه عبارة مرور عربية طويلة', 'English words with spaces 2026', '🙂'.repeat(64), 'xY word '.repeat(64)]) assert.equal(passwordFormSchema.parse({ password, confirmation: password }).password, password)
  assert.equal(passwordFormSchema.safeParse({ password: 'short', confirmation: 'short' }).success, false)
  assert.equal(passwordFormSchema.safeParse({ password: 'A much longer passphrase', confirmation: 'Different phrase entirely' }).success, false)
})
test('login accepts an identifier rather than an email-only field and requires actual credentials', () => {
  assert.equal(loginFormSchema.parse({ identifier: '00963947754167', password: 'An existing passphrase', remember: false }).identifier, '00963947754167')
  assert.equal(loginFormSchema.safeParse({ identifier: '', password: '', remember: false }).success, false)
})
