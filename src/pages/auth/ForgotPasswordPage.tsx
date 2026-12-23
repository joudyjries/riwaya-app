import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { AuthError, AuthFrame } from '@/features/auth/auth-ui'
import { useForgotPassword } from '@/features/auth/auth-hooks'
export default function ForgotPasswordPage() {
  const { t } = useTranslation('accountAuth'), [identifier, setIdentifier] = useState(''), mutation = useForgotPassword()
  const submit = (event: FormEvent) => { event.preventDefault(); mutation.mutate(identifier.trim()) }
  return <AuthFrame title={t('forgotTitle')} description={t('forgotSubtitle')}>{mutation.isSuccess ? <p className="ra-alert ra-success" role="status">{t('recoverySaved')}</p> : <form className="ra-form" onSubmit={submit}><label className="ra-field">{t('identifier')}<input value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={254} dir="ltr" /></label><AuthError error={mutation.error} /><button className="ra-button" type="submit" disabled={mutation.isPending}>{t(mutation.isPending ? 'waiting' : 'requestRecovery')}</button></form>}<Link className="ra-support" to="/login">{t('backLogin')}</Link></AuthFrame>
}
