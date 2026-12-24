import { useState } from 'react'
import { ArrowLeft, ArrowUpLeft, ExternalLink, Maximize2, Minimize2, RefreshCcw } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { getLocalizedText } from '@/lib/localization'
import { getTemplateBySlug } from '@/services/templates.service'
import { EmptyState, Loading } from '@/components/ui'
import { SeoMeta } from '@/components/shared'

type PreviewDevice = 'mobile' | 'tablet' | 'desktop'

export default function TemplatePreviewPage() {
  const { slug } = useParams()
  const { t, i18n } = useTranslation()
  const [device, setDevice] = useState<PreviewDevice>('mobile')
  const [reloadKey, setReloadKey] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [embedError, setEmbedError] = useState(false)
  const { data: template, isLoading } = useQuery({
    queryKey: ['template-preview', slug],
    queryFn: () => getTemplateBySlug(slug ?? ''),
    enabled: Boolean(slug),
  })

  const title = template ? getLocalizedText(template.name, i18n.language) : t('templates.previewTemplate')

  if (isLoading) {
    return <><SeoMeta title={t('templates.previewTemplate')} description={t('templates.description')} /><Loading label={t('common.loading')} /></>
  }

  if (!template || !template.isPublished || template.status === 'draft') {
    return <><SeoMeta title={t('templates.previewTemplate')} description={t('templates.noResultsDescription')} /><section className="page-shell"><div className="container-shell"><EmptyState title={t('templates.templateNotFound')} description={t('templates.templateNotFoundDescription')} action={<Link className="button button-outline" to="/templates">{t('templates.backToTemplates')}</Link>} /></div></section></>
  }

  const hasDirectPreview = template.status === 'ready' && Boolean(template.demoUrl)
  const isInteractive = hasDirectPreview && template.allowEmbed
  const conceptActionHref = template.status === 'ready' ? `/create-invitation?template=${template.id}` : `/contact?template=${template.slug}`
  const conceptActionLabel = template.status === 'coming_soon' ? t('templates.requestUpdate') : template.status === 'ready' ? t('templates.chooseTemplate') : t('templates.requestExecution')
  const toggleFullscreen = () => setIsFullscreen((current) => !current)
  const deviceLabel = { mobile: t('templates.deviceMobile'), tablet: t('templates.deviceTablet'), desktop: t('templates.deviceDesktop') }

  return (
    <>
      <SeoMeta title={`${t('templates.previewTemplate')}: ${title}`} description={getLocalizedText(template.description, i18n.language)} image={`${window.location.origin}${template.coverImage}`} />
      <section className="riwaya-dark-section min-h-[calc(100vh-9.5rem)] bg-brand-dark pb-28 pt-10 text-ivory lg:pb-12">
        <div className="container-shell">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div><Link className="inline-flex items-center gap-2 text-sm font-bold text-ivory/55 transition-colors hover:text-brand-champagne" to={`/templates/${template.slug}`}><ArrowLeft aria-hidden="true" size={16} />{t('templates.backToDetails')}</Link><h1 className="mt-5 font-display text-4xl text-ivory sm:text-5xl">{title}</h1></div>
            <div className="flex flex-wrap gap-2">
              {(['mobile', 'tablet', 'desktop'] as PreviewDevice[]).map((item) => <button key={item} className={`button button-sm ${device === item ? 'button-gold' : 'button-light'}`} type="button" onClick={() => setDevice(item)} aria-pressed={device === item}>{deviceLabel[item]}</button>)}
              <button className="button button-light button-sm" type="button" onClick={toggleFullscreen}>{isFullscreen ? <Minimize2 aria-hidden="true" size={15} /> : <Maximize2 aria-hidden="true" size={15} />}{isFullscreen ? t('templates.exitFullscreen') : t('templates.fullscreen')}</button>
            </div>
          </div>

          {!isInteractive ? (
            <div className="mt-10 grid gap-5 lg:grid-cols-2">
              <div className="space-y-3"><div className="grid grid-cols-2 gap-3">{template.gallery.map((image) => <img key={image} className="aspect-[0.76] w-full rounded-card object-cover" src={image} alt={`${title} — ${t('templates.gallery')}`} loading="lazy" decoding="async" />)}</div>{template.videoUrl && <video className="aspect-video w-full rounded-card bg-brand-primary object-cover" controls preload="metadata" src={template.videoUrl}>{t('templates.videoUnsupported')}</video>}</div>
              <div className="flex flex-col justify-center rounded-card border border-brand-champagne/20 bg-ivory/[0.04] p-6 sm:p-10"><p className="eyebrow">{hasDirectPreview ? t('templates.status.ready') : t(`templates.status.${template.status === 'on_demand' ? 'onDemand' : 'comingSoon'}`)}</p><h2 className="mt-4 font-display text-4xl text-ivory">{hasDirectPreview ? t('templates.previewNotEmbeddableTitle') : t('templates.conceptPreviewTitle')}</h2><p className="mt-4 max-w-lg text-sm leading-7 text-ivory/60">{hasDirectPreview ? t('templates.previewNotEmbeddableNote') : t('templates.conceptPreviewNote')}</p>{hasDirectPreview && <a className="button button-light mt-8 self-start" href={template.demoUrl} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" size={15} />{t('templates.openDirect')}</a>}<Link className="button button-gold mt-3 self-start" to={conceptActionHref}>{conceptActionLabel}<ArrowUpLeft aria-hidden="true" size={16} /></Link></div>
            </div>
          ) : (
            <div className={isFullscreen ? 'fixed inset-0 z-[70] flex flex-col bg-brand-dark p-4 sm:p-8' : 'mt-10'}>
              {isFullscreen && <div className="mb-4 flex items-center justify-between"><span className="font-display text-2xl text-ivory">{title}</span><button className="button button-light button-sm" type="button" onClick={toggleFullscreen}><Minimize2 aria-hidden="true" size={15} />{t('templates.exitFullscreen')}</button></div>}
              <div className="flex justify-center rounded-panel border border-brand-champagne/15 bg-brand-primary/40 p-4 sm:p-8">
                <div className={`preview-device preview-device-${device}`}>
                  <iframe key={reloadKey} className="h-full w-full border-0 bg-surface" src={template.demoUrl} title={`${t('templates.previewTemplate')}: ${title}`} allow="autoplay; fullscreen" onError={() => setEmbedError(true)} />
                </div>
              </div>
              {embedError && <div className="mt-5 rounded-card border border-brand-gold/40 bg-brand-gold/10 p-4 text-sm text-brand-champagne" role="alert">{t('templates.embedBlocked')} <a className="font-bold underline" href={template.demoUrl} target="_blank" rel="noreferrer">{t('templates.openDirect')}</a></div>}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2"><button className="button button-light button-sm" type="button" onClick={() => { setEmbedError(false); setReloadKey((key) => key + 1) }}><RefreshCcw aria-hidden="true" size={15} />{t('templates.reload')}</button><a className="button button-light button-sm" href={template.demoUrl} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" size={15} />{t('templates.openNewTab')}</a></div>
            </div>
          )}

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-champagne/25 bg-brand-dark/95 p-3 backdrop-blur-md lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"><div className="mx-auto flex max-w-lg justify-center gap-2 lg:max-w-none"><Link className="button button-gold flex-1 lg:flex-none" to={template.status === 'ready' ? `/create-invitation?template=${template.id}` : `/contact?template=${template.slug}`}>{template.status === 'on_demand' ? t('templates.requestExecution') : template.status === 'coming_soon' ? t('templates.requestUpdate') : t('templates.chooseTemplate')}<ArrowUpLeft aria-hidden="true" size={16} /></Link><Link className="button button-light" to={`/templates/${template.slug}`}>{t('templates.backToDetails')}</Link></div></div>
        </div>
      </section>
    </>
  )
}
