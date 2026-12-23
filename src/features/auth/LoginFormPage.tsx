import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { AuthError, AuthFrame, PasswordInput } from './auth-ui'
import { demoMode, useDemoPreview, useLogin } from './auth-hooks'
import { loginFormSchema, safeReturnPath } from './auth-schemas'

export default function LoginFormPage() {
  const { t } = useTranslation('accountAuth'), mutation = useLogin(), navigate = useNavigate(), location = useLocation()
  const form = useForm({ resolver: zodResolver(loginFormSchema), defaultValues: { identifier: '', password: '', remember: false } })
  const submit = form.handleSubmit(async (input) => { try { const result = await mutation.mutateAsync(input); navigate(safeReturnPath((location.state as { from?: string } | null)?.from, result.user.role), { replace: true }) } catch { /* Shown inline. */ } })
  return <AuthFrame title={t('welcome')} description={t('subtitle')}>{(location.state as { accountCompleted?: string } | null)?.accountCompleted && <p className="ra-alert ra-success" role="status">{t((location.state as { accountCompleted: string }).accountCompleted === 'activation' ? 'activated' : 'resetDone')}</p>}<form className="ra-form" onSubmit={(event) => void submit(event)} noValidate><div className="ra-field"><label htmlFor="login-identifier">{t('identifier')}</label><input id="login-identifier" {...form.register('identifier')} autoComplete="username" autoCapitalize="none" spellCheck={false} inputMode="text" dir="ltr" aria-invalid={Boolean(form.formState.errors.identifier)} aria-describedby="login-identifier-error" />{form.formState.errors.identifier && <span className="ra-error" id="login-identifier-error">{t(form.formState.errors.identifier.message ?? 'required')}</span>}</div><PasswordInput id="login-password" label={t('password')} autoComplete="current-password" {...form.register('password')} error={form.formState.errors.password ? t(form.formState.errors.password.message ?? 'required') : undefined} /><div className="ra-options"><label><input type="checkbox" {...form.register('remember')} />{t('remember')}</label><Link to="/forgot-password">{t('forgot')}</Link></div><AuthError error={mutation.error} /><button className="ra-button" type="submit" disabled={mutation.isPending}>{mutation.isPending ? t('waiting') : t('login')}</button></form>{demoMode && <button className="ra-support" type="button" onClick={() => { useDemoPreview.getState().select(true); navigate('/dashboard') }}>{t('demo')}</button>}</AuthFrame>
}
