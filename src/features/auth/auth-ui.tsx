import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiClientError } from '@/services/api/client'
import { siteConfig } from '@/config/site'
import { useLocaleStore } from '@/stores/locale.store'
import './auth-copy'
import './auth.css'

export function AuthBrand() { return <Link to="/" className="ra-brand" aria-label="RIWAYA"><span className="home-crest" aria-hidden="true" /><span className="home-wordmark" aria-hidden="true" /></Link> }
export function AuthFrame({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  const { t } = useTranslation('accountAuth'), language = useLocaleStore((state) => state.language), setLanguage = useLocaleStore((state) => state.setLanguage)
  return <section className="riwaya-auth" dir={language === 'ar' ? 'rtl' : 'ltr'}><div className="ra-card"><div className="ra-top"><AuthBrand /><button className="ra-language" type="button" onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')} aria-label={t('language')}>{language === 'ar' ? 'English' : 'العربية'}</button></div><div className="ra-rule" aria-hidden="true" /><h1>{title}</h1>{description && <p className="ra-subtitle">{description}</p>}{children}<a className="ra-support" href={siteConfig.whatsappUrl} target="_blank" rel="noopener noreferrer">{t('support')}</a></div></section>
}
export function PasswordInput({ label, error, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; id: string }) {
  const [visible, setVisible] = useState(false), { t } = useTranslation('accountAuth')
  return <div className="ra-field"><label htmlFor={id}>{label}</label><div className="ra-password"><input {...props} id={id} type={visible ? 'text' : 'password'} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} /><button type="button" aria-label={t(visible ? 'hidePassword' : 'showPassword')} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>{error && <span id={`${id}-error`} className="ra-error">{error}</span>}</div>
}
export function AuthError({ error }: { error: unknown }) { const { t } = useTranslation('accountAuth'); return error ? <p className="ra-alert" role="alert">{error instanceof ApiClientError ? t(`errors.${error.code}`, { defaultValue: t('network') }) : t('network')}</p> : null }
export function AuthLoadingScreen({ error, retry }: { error?: unknown; retry?: () => void }) { const { t } = useTranslation('accountAuth'); return <AuthFrame title={t('waiting')}><div className="ra-loading" role="status" aria-label={t('waiting')} />{Boolean(error) && <><AuthError error={error} /><button className="ra-button" type="button" onClick={retry}>{t('retry')}</button></>}</AuthFrame> }
