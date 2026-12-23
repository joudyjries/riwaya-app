import { formatMoneyAmount, getCurrencyLabel } from '@/config/currency'
import { ArrowUpLeft, Check } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import type { MarketingPlan } from '@/types/marketing'
import { Badge } from '@/components/ui'
import { cn } from '@/lib/cn'

interface PricingPlanCardProps {
  plan: MarketingPlan
  compact?: boolean
}

export function PricingPlanCard({ plan, compact = false }: PricingPlanCardProps) {
  const { t, i18n } = useTranslation()

  return (
    <article className={cn('relative flex flex-col rounded-card border p-6 shadow-sm sm:p-8', plan.featured ? 'border-brand-primary bg-brand-primary text-ivory shadow-lift' : 'border-divider bg-surface', compact && 'p-5 sm:p-6')}>
      {plan.featured && <Badge className="absolute end-6 top-6" tone="gold">{t('pricing.popular')}</Badge>}
      <h3 className={cn('font-display text-3xl', plan.featured ? 'text-ivory' : 'text-heading')}>{t(plan.titleKey)}</h3>
      <p className={cn('mt-3 min-h-14 text-sm leading-6', plan.featured ? 'text-ivory/60' : 'text-muted')}>{t(plan.descriptionKey)}</p>
      <div className="mt-8 flex flex-wrap items-end gap-x-2 gap-y-3 border-b border-current/10 pb-7">
        <span className={cn('font-display text-6xl leading-none', plan.featured ? 'text-brand-champagne' : 'text-content')}>{plan.price === '—' ? plan.price : formatMoneyAmount(Number(plan.price), i18n.language)}</span>
        <span className={cn('pb-1 text-xs', plan.featured ? 'text-ivory/50' : 'text-muted')}>
          {plan.price !== '—' ? `${getCurrencyLabel(i18n.language)} / ${t(plan.cadenceKey)}` : t(plan.cadenceKey)}
        </span>
      </div>
      <ul className="mt-7 flex-1 space-y-4">
        {plan.featureKeys.map((feature) => (
          <li key={feature} className={cn('flex items-center gap-3 text-sm', plan.featured ? 'text-ivory/75' : 'text-muted')}>
            <Check aria-hidden="true" className={plan.featured ? 'text-brand-champagne' : 'text-brand-gold'} size={16} />
            {t(feature)}
          </li>
        ))}
      </ul>
      <Link className={cn('button mt-9 w-full', plan.featured ? 'button-gold' : 'button-outline')} to={plan.actionHref}>
        {t(plan.actionKey)}
        <ArrowUpLeft aria-hidden="true" size={16} />
      </Link>
    </article>
  )
}
