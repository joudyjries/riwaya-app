import { ArrowUpLeft, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { BrandMark, SeoMeta } from '@/components/shared'
import { Button, Input } from '@/components/ui'

export default function RegisterPage() {
  const { t } = useTranslation()

  return (
    <>
      <SeoMeta title={t('auth.registerButton')} description={t('auth.registerDescription')} />
      <section className="min-h-[70vh] px-5 py-16 sm:px-8 lg:py-24">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-panel border border-divider bg-surface shadow-card lg:grid-cols-[0.8fr_1.2fr]">
          <div className="relative hidden bg-brand-primary p-10 text-ivory lg:flex lg:flex-col lg:justify-between">
            <div className="editorial-grid absolute inset-0 opacity-60" />
            <div className="relative"><BrandMark light /></div>
            <div className="relative"><div className="gold-rule mb-5" /><p className="font-display text-5xl leading-[0.95]">{t('auth.registerTitle')}</p></div>
            <p className="relative text-xs text-ivory/45">{t('brand.tagline')}</p>
          </div>
          <div className="p-6 sm:p-10 lg:p-14">
            <p className="eyebrow">RIWAYA / ACCOUNT</p>
            <h1 className="mt-4 font-display text-5xl leading-none text-heading">{t('auth.registerTitle')}</h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted">{t('auth.registerDescription')}</p>
            <form className="mt-9 space-y-5" onSubmit={(event) => event.preventDefault()}>
              <Input required label={t('auth.nameLabel')} name="name" placeholder={t('auth.namePlaceholder')} />
              <Input required type="email" label={t('auth.emailLabel')} name="email" placeholder={t('auth.emailPlaceholder')} dir="ltr" />
              <Input required type="password" label={t('auth.passwordLabel')} name="password" placeholder={t('auth.passwordPlaceholder')} dir="ltr" />
              <Button className="w-full" type="submit" disabled trailingIcon={<ArrowUpLeft aria-hidden="true" size={16} />}>{t('auth.registerButton')}</Button>
            </form>
            <p className="mt-4 text-center text-xs leading-5 text-muted">{t('auth.foundationNote')}</p>
            <div className="mt-8 flex items-center justify-center gap-1 text-sm text-muted"><span>{t('auth.hasAccount')}</span><Link className="font-bold text-content underline decoration-brand-gold underline-offset-4" to="/login">{t('auth.loginLink')}</Link></div>
            <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted"><LockKeyhole aria-hidden="true" size={13} />{t('common.optional')}</p>
          </div>
        </div>
      </section>
    </>
  )
}
