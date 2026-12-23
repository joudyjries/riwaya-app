import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { AuthFrame } from './auth-ui'
export default function RegistrationPolicyPage() { const { t } = useTranslation('accountAuth'); return <AuthFrame title={t('registrationTitle')} description={t('registrationNote')}><Link className="ra-button ra-button--outline" to="/login">{t('backLogin')}</Link></AuthFrame> }
