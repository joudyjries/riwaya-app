import { formatMoney } from '@/config/currency'
import { useState } from 'react'
import { ArrowUpLeft, Check, Clock3, ExternalLink, Heart, Languages, Share2, Star } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { useFavoritesStore } from '@/stores/favorites.store'
import { getLocalizedText } from '@/lib/localization'
import { shareLink } from '@/lib/share'
import { getSimilarTemplates, getTemplateBySlug } from '@/services/templates.service'
import { Badge, EmptyState, Loading } from '@/components/ui'
import { PhonePreview, SectionHeading, SeoMeta, TemplateCard } from '@/components/shared'

export default function TemplateDetailPage() {
  const { slug } = useParams()
  const { t, i18n } = useTranslation()
  const [selectedImage, setSelectedImage] = useState<{ templateId: string; image: string } | null>(null)
  const [shared, setShared] = useState(false)
  const favoriteIds = useFavoritesStore((state) => state.favoriteIds)
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite)
  const { data: template, isLoading } = useQuery({
    queryKey: ['template', slug],
    queryFn: () => getTemplateBySlug(slug ?? ''),
    enabled: Boolean(slug),
  })
  const { data: similarTemplates = [] } = useQuery({
    queryKey: ['similar-templates', template?.id],
    queryFn: () => getSimilarTemplates(template!),
    enabled: Boolean(template),
  })

  const title = template ? getLocalizedText(template.name, i18n.language) : t('templates.templateDetails')
  const description = template ? getLocalizedText(template.description, i18n.language) : t('templates.noResultsDescription')

  if (isLoading) {
    return <><SeoMeta title={t('templates.templateDetails')} description={t('templates.description')} /><Loading label={t('common.loading')} /></>
  }

  if (!template || !template.isPublished || template.status === 'draft') {
    return (
      <>
        <SeoMeta title={t('templates.templateDetails')} description={t('templates.noResultsDescription')} />
        <section className="page-shell"><div className="container-shell"><EmptyState title={t('templates.templateNotFound')} description={t('templates.templateNotFoundDescription')} action={<Link className="button button-outline" to="/templates">{t('templates.backToTemplates')}</Link>} /></div></section>
      </>
    )
  }

  const isFavorite = favoriteIds.includes(template.id)
  const isReady = template.status === 'ready' && Boolean(template.demoUrl)
  const actionHref = template.status === 'ready' ? `/create-invitation?template=${template.id}` : `/contact?template=${template.slug}`
  const actionLabel = template.status === 'on_demand' ? t('templates.requestExecution') : template.status === 'coming_soon' ? t('templates.requestUpdate') : t('templates.chooseTemplate')
  const statusLabel = {
    ready: t('templates.status.ready'),
    on_demand: t('templates.status.onDemand'),
    coming_soon: t('templates.status.comingSoon'),
    draft: t('templates.status.draft'),
  }[template.status]
  const statusTone = template.status === 'ready' ? 'success' : template.status === 'coming_soon' ? 'muted' : 'gold'
  const deliveryLabel = template.deliveryTime ? `${template.deliveryTime.value} ${t(`templates.delivery.${template.deliveryTime.unit}`)}` : t('templates.delivery.custom')
  const activeImage = selectedImage?.templateId === template.id ? selectedImage.image : template.coverImage

  const handleShare = async () => {
    try {
      const result = await shareLink({ title, url: window.location.href })
      if (result === 'copied') {
        setShared(true)
        window.setTimeout(() => setShared(false), 1800)
      }
    } catch {
      // Share cancellation is intentionally silent.
    }
  }

  return (
    <>
      <SeoMeta title={title} description={description} image={`${window.location.origin}${template.coverImage}`} />
      <section className="page-shell pb-32 lg:pb-24">
        <div className="container-shell">
          <Link className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-muted transition-colors hover:text-heading" to="/templates">
            <ArrowUpLeft aria-hidden="true" size={16} />{t('templates.backToTemplates')}
          </Link>
          <div className="grid gap-12 lg:grid-cols-[0.96fr_1.04fr] lg:items-start lg:gap-16">
            <div>
              <div className="relative mx-auto max-w-[25rem] rounded-panel border border-brand-champagne/45 bg-brand-primary p-4 shadow-lift sm:p-6">
                <div className="absolute inset-4 border border-brand-champagne/20 sm:inset-6" />
                <div className="relative flex min-h-[31rem] items-center justify-center overflow-hidden rounded-card bg-brand-dark/40 p-8 sm:min-h-[38rem]">
                  <img className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-screen" src={activeImage} alt="" />
                  <div className="absolute inset-0 bg-brand-dark/40" />
                  <div className="relative scale-[1.05] sm:scale-[1.18]"><PhonePreview template={template} label={t('templates.interactivePreview')} /></div>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-4 gap-3" aria-label={t('templates.gallery')}>
                {[template.coverImage, ...template.gallery.filter((image) => image !== template.coverImage)].slice(0, 4).map((image) => (
                  <button key={image} className={`overflow-hidden rounded-md border bg-surface p-1 transition ${activeImage === image ? 'border-brand-gold ring-2 ring-brand-gold/25' : 'border-divider hover:border-brand-champagne'}`} type="button" onClick={() => setSelectedImage({ templateId: template.id, image })} aria-label={`${t('templates.viewImage')}: ${title}`} aria-current={activeImage === image}>
                    <img className="aspect-square w-full rounded-sm object-cover" src={image} alt="" loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
              {template.videoUrl && <video className="mt-5 aspect-video w-full rounded-card bg-brand-dark object-cover" controls preload="metadata" src={template.videoUrl}>{t('templates.videoUnsupported')}</video>}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={statusTone}>{statusLabel}</Badge>
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-brand-gold">{t(`occasions.${template.categoryIds[0]}`)}</span>
              </div>
              <h1 className="mt-5 max-w-2xl font-display text-5xl leading-[0.94] tracking-[-0.04em] text-heading sm:text-7xl">{title}</h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-muted">{description}</p>

              <div className="mt-8 flex flex-wrap gap-3">
                {isReady && <Link className="button button-primary" to={`/templates/${template.slug}/preview`}><ExternalLink aria-hidden="true" size={16} />{t('templates.openPreview')}</Link>}
                <Link className="button button-gold" to={actionHref}>{actionLabel}<ArrowUpLeft aria-hidden="true" size={16} /></Link>
                <button className={`button button-outline ${isFavorite ? 'border-brand-gold bg-brand-champagne/15' : ''}`} type="button" onClick={() => toggleFavorite(template.id)} aria-pressed={isFavorite}><Star aria-hidden="true" fill={isFavorite ? 'currentColor' : 'none'} size={16} />{isFavorite ? t('templates.removeFavorite') : t('templates.addFavorite')}</button>
                <button className="button button-outline" type="button" onClick={() => { void handleShare() }}><Share2 aria-hidden="true" size={16} />{shared ? t('templates.copied') : t('templates.shareTemplate')}</button>
              </div>

              <div className="mt-10 grid gap-4 border-y border-divider py-6 sm:grid-cols-2">
                <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-champagne/25 text-content"><Clock3 aria-hidden="true" size={17} /></span><div><p className="text-xs font-bold text-muted">{t('templates.deliveryTime')}</p><p className="mt-1 text-sm font-bold text-heading">{deliveryLabel}</p></div></div>
                <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-champagne/25 text-content"><Languages aria-hidden="true" size={17} /></span><div><p className="text-xs font-bold text-muted">{t('templates.supportedLanguages')}</p><p className="mt-1 text-sm font-bold text-heading">{template.supportedLanguages.map((language) => t(language === 'ar' ? 'common.arabic' : 'common.english')).join(' / ')}</p></div></div>
                <div className="flex items-start gap-3 sm:col-span-2"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-champagne/25 text-content"><Heart aria-hidden="true" size={17} /></span><div><p className="text-xs font-bold text-muted">{t('templates.price')}</p><p className="mt-1 font-display text-3xl text-heading">{template.price !== undefined ? formatMoney(template.price, i18n.language) : t('templates.customPrice')}</p></div></div>
              </div>

              <div className="mt-9 grid gap-8 sm:grid-cols-2">
                <div><h2 className="font-display text-2xl text-heading">{t('templates.suitableFor')}</h2><div className="mt-4 flex flex-wrap gap-2">{template.categoryIds.map((category) => <Badge key={category} tone="plum">{t(`occasions.${category}`)}</Badge>)}</div></div>
                <div><h2 className="font-display text-2xl text-heading">{t('templates.stylesTitle')}</h2><div className="mt-4 flex flex-wrap gap-2">{template.styles.map((style) => <Badge key={style} tone="muted">{t(`templates.styles.${style}`)}</Badge>)}</div></div>
                <div><h2 className="font-display text-2xl text-heading">{t('templates.colorsAvailable')}</h2><div className="mt-4 flex flex-wrap items-center gap-3">{template.colors.map((color) => <span key={color.id} className="inline-flex items-center gap-2 text-xs font-bold text-muted"><span className="size-6 rounded-full border border-divider shadow-sm" style={{ backgroundColor: color.hex }} />{t(color.labelKey)}</span>)}</div></div>
                <div><h2 className="font-display text-2xl text-heading">{t('templates.features')}</h2><ul className="mt-4 space-y-2">{template.features.map((feature) => <li key={feature} className="flex items-center gap-2 text-sm text-muted"><Check aria-hidden="true" className="text-brand-gold" size={15} />{t(`templates.featureLabels.${feature}`)}</li>)}</ul></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {similarTemplates.length > 0 && <section className="section-shell bg-canvas"><div className="container-shell"><SectionHeading eyebrow={t('templates.similarEyebrow')} title={t('templates.similarTemplates')} description={t('templates.similarDescription')} /><div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{similarTemplates.map((similar) => <TemplateCard key={similar.id} template={similar} />)}</div></div></section>}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-champagne/30 bg-brand-primary/95 p-3 shadow-lift backdrop-blur-md lg:hidden"><div className="mx-auto flex max-w-lg gap-2"><Link className="button button-gold flex-1" to={actionHref}>{actionLabel}<ArrowUpLeft aria-hidden="true" size={16} /></Link>{isReady && <Link className="button button-outline" to={`/templates/${template.slug}/preview`} aria-label={t('templates.openPreview')}><ExternalLink aria-hidden="true" size={17} /></Link>}</div></div>
    </>
  )
}
