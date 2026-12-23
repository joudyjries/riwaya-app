import { formatMoney } from '@/config/currency'
import { useState, type MouseEvent } from 'react'
import { ArrowUpLeft, Check, Share2, Star } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import type { InvitationTemplate } from '@/types/template'
import { useFavoritesStore } from '@/stores/favorites.store'
import { getLocalizedText } from '@/lib/localization'
import { shareLink } from '@/lib/share'
import { Badge } from '@/components/ui'
import { PhonePreview } from './phone-preview'

interface TemplateCardProps {
  template: InvitationTemplate
}

export function TemplateCard({ template }: TemplateCardProps) {
  const { t, i18n } = useTranslation()
  const [shared, setShared] = useState(false)
  const isFavorite = useFavoritesStore((state) => state.favoriteIds.includes(template.id))
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite)
  const name = getLocalizedText(template.name, i18n.language)
  const description = getLocalizedText(template.description, i18n.language)
  const statusLabel = {
    ready: t('templates.status.ready'),
    on_demand: t('templates.status.onDemand'),
    coming_soon: t('templates.status.comingSoon'),
    draft: t('templates.status.draft'),
  }[template.status]
  const tone = template.status === 'ready' ? 'success' : template.status === 'coming_soon' ? 'muted' : 'gold'

  const handleShare = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    try {
      const result = await shareLink({ title: name, url: `${window.location.origin}/templates/${template.slug}` })
      if (result === 'copied') {
        setShared(true)
        window.setTimeout(() => setShared(false), 1800)
      }
    } catch {
      // Share cancellation is intentionally silent.
    }
  }

  const handleFavorite = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    toggleFavorite(template.id)
  }

  return (
    <article className="group overflow-hidden rounded-card border border-divider bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[0.94] overflow-hidden p-3 sm:p-4" style={{ backgroundColor: template.colors[0].hex }}>
        <img className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-multiply" src={template.coverImage} alt="" loading="lazy" decoding="async" />
        <div className="absolute inset-3 border border-divider sm:inset-4" />
        <Link className="absolute inset-0 flex items-center justify-center" to={`/templates/${template.slug}`} aria-label={`${t('templates.previewTemplate')}: ${name}`}>
          <div className="scale-[0.62] transition duration-500 group-hover:scale-[0.67] sm:scale-[0.68] sm:group-hover:scale-[0.73]"><PhonePreview template={template} compact label={statusLabel} /></div>
        </Link>
        <span className="absolute start-5 top-5"><Badge tone={tone}>{statusLabel}</Badge></span>
        <div className="absolute end-5 top-5 flex gap-1.5">
          <button className={`icon-button size-8 border border-divider bg-surface/80 backdrop-blur-sm ${isFavorite ? 'text-brand-gold' : 'text-content'}`} type="button" onClick={handleFavorite} aria-pressed={isFavorite} aria-label={isFavorite ? t('templates.removeFavorite') : t('templates.addFavorite')}>
            <Star aria-hidden="true" fill={isFavorite ? 'currentColor' : 'none'} size={15} />
          </button>
          <button className="icon-button size-8 border border-divider bg-surface/80 text-content backdrop-blur-sm" type="button" onClick={handleShare} aria-label={shared ? t('templates.copied') : t('templates.shareTemplate')}>
            {shared ? <Check aria-hidden="true" size={15} /> : <Share2 aria-hidden="true" size={15} />}
          </button>
        </div>
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.13em] text-brand-gold">{t(`occasions.${template.categoryIds[0]}`)}</p>
            <h3 className="mt-2 font-display text-2xl text-heading">{name}</h3>
          </div>
          <Link className="icon-button shrink-0 border border-divider text-content transition group-hover:border-brand-gold" to={`/templates/${template.slug}`} aria-label={t('templates.viewTemplate')}>
            <ArrowUpLeft aria-hidden="true" size={17} />
          </Link>
        </div>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">{description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[0.68rem] font-bold text-muted">
          {template.styles.slice(0, 2).map((style) => <span key={style}>{t(`templates.styles.${style}`)}</span>)}
          {template.price !== undefined && <span className="ms-auto text-content">{formatMoney(template.price, i18n.language)}</span>}
        </div>
      </div>
    </article>
  )
}
