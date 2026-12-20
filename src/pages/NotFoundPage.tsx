import { ArrowUpLeft, BookOpen } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { SeoMeta } from '@/components/shared'

export default function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <>
      <SeoMeta title={t('errors.notFoundTitle')} description={t('errors.notFoundDescription')} />
      <section className="page-shell flex items-center">
        <div className="container-shell">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-full border border-brand-champagne bg-brand-champagne/20 text-content"><BookOpen aria-hidden="true" size={25} /></span>
            <p className="eyebrow mt-7">RIWAYA / 404</p>
            <h1 className="mt-4 font-display text-6xl leading-none text-heading sm:text-8xl">{t('errors.notFoundTitle')}</h1>
            <p className="mt-5 text-sm leading-7 text-muted">{t('errors.notFoundDescription')}</p>
            <Link className="button button-primary mt-8" to="/">{t('errors.backHome')}<ArrowUpLeft aria-hidden="true" size={16} /></Link>
          </div>
        </div>
      </section>
    </>
  )
}
