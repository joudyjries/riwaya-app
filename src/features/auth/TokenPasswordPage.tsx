import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { authApi } from './auth-api'
import { AuthError, AuthFrame, PasswordInput } from './auth-ui'
import { useActivateAccount, useResetPassword } from './auth-hooks'
import { passwordFormSchema } from './auth-schemas'
const captured = new Map<string, string>()
function captureToken() {
  const key = window.location.pathname, token = new URLSearchParams(window.location.hash.slice(1)).get('token')
  if (token) { captured.set(key, token); window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search) }
  return captured.get(key) ?? ''
}
export default function TokenPasswordPage({ kind }: { kind: 'activation' | 'reset' }) {
  const navigate = useNavigate()
  const { t } = useTranslation('accountAuth'), [token] = useState(captureToken), activate = useActivateAccount(), reset = useResetPassword(), mutation = kind === 'activation' ? activate : reset
  const tokenValid = /^[a-f0-9]{64}$/.test(token)
  const valid = useQuery({ queryKey: ['account-token', kind, token], queryFn: () => authApi.tokenStatus(token, kind), enabled: tokenValid, retry: false, gcTime: 0, staleTime: 0 })
  useEffect(() => { if (!mutation.isSuccess) return; const timer = setTimeout(() => navigate('/login', { replace: true, state: { accountCompleted: kind } }), 1400); return () => clearTimeout(timer) }, [mutation.isSuccess, kind, navigate])
  const form = useForm({ resolver: zodResolver(passwordFormSchema), defaultValues: { password: '', confirmation: '' } })
  const submit = form.handleSubmit(async ({ password }) => { try { await mutation.mutateAsync({ token, password }); captured.delete(window.location.pathname); form.reset() } catch { /* Shown inline. */ } })
  return <AuthFrame title={t(kind === 'activation' ? 'activationTitle' : 'resetTitle')} description={t(kind === 'activation' ? 'activationSubtitle' : 'passwordPolicy')}>{!tokenValid ? <p className="ra-alert" role="alert">{t('errors.TOKEN_INVALID')}</p> : mutation.isSuccess ? <div><p className="ra-alert ra-success" role="status">{t(kind === 'activation' ? 'activated' : 'resetDone')}</p><Link className="ra-button" to="/login">{t('login')}</Link></div> : valid.isPending ? <p className="ra-note" role="status">{t('waiting')}</p> : valid.isError ? <><AuthError error={valid.error} /><button className="ra-button ra-button--outline" type="button" onClick={() => void valid.refetch()}>{t('retry')}</button></> : <form className="ra-form" onSubmit={(event) => void submit(event)}><PasswordInput id="token-password" label={t('password')} {...form.register('password')} autoComplete="new-password" error={form.formState.errors.password ? t(form.formState.errors.password.message ?? 'passwordPolicy') : undefined} /><PasswordInput id="token-confirm" label={t('confirmation')} {...form.register('confirmation')} autoComplete="new-password" error={form.formState.errors.confirmation ? t(form.formState.errors.confirmation.message ?? 'passwordMatch') : undefined} /><p className="ra-note">{t('passwordPolicy')}</p><AuthError error={mutation.error} /><button className="ra-button" type="submit" disabled={mutation.isPending}>{t(mutation.isPending ? 'waiting' : kind === 'activation' ? 'activate' : 'reset')}</button></form>}</AuthFrame>
}
