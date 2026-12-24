import { useEffect, useRef, type KeyboardEvent } from 'react'
import { ArrowUpLeft, ChevronLeft, ChevronRight, Expand, ExternalLink, Link2, X } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { siteConfig } from '@/config/site'
import { SocialIcon } from '@/components/shared/social-icon'
import { publicTemplateReference, resolvePublicTemplateImage } from '@/services/public-templates.service'
import type { PublicTemplateRecord } from '../../../packages/shared/src/templates'

interface DesignLightboxProps {
  design: PublicTemplateRecord
  designs: PublicTemplateRecord[]
  onSelect: (design: PublicTemplateRecord) => void
  onClose: () => void
}

export function DesignLightbox({ design, designs, onSelect, onClose }: DesignLightboxProps) {
  const { t, i18n } = useTranslation()
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const isArabic = i18n.language.startsWith('ar')
  const name = isArabic ? design.nameAr : design.nameEn
  const category = isArabic ? design.categoryNameAr : design.categoryNameEn
  const description = isArabic ? design.descriptionAr : design.descriptionEn
  const reference = publicTemplateReference(design)
  const fullImageUrl = resolvePublicTemplateImage(design.previewImage, 'full')
  const index = Math.max(0, designs.findIndex((item) => item.id === design.id))
  const rtl = i18n.dir() === 'rtl'
  const whatsapp = new URL(siteConfig.whatsappUrl)
  whatsapp.searchParams.set('text', t('designGallery.requestMessage', { name, category, reference, url: window.location.href }))

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    const htmlOverflow = document.documentElement.style.overflow
    const bodyOverflow = document.body.style.overflow
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    element.showModal()
    closeButton.current?.focus({ preventScroll: true })
    return () => {
      element.close()
      document.documentElement.style.overflow = htmlOverflow
      document.body.style.overflow = bodyOverflow
    }
  }, [])

  function move(direction: number) {
    if (designs.length === 0) return
    onSelect(designs[(index + direction + designs.length) % designs.length])
  }

  function navigate(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      move((event.key === 'ArrowLeft') === rtl ? 1 : -1)
    } else if (event.key === 'Home' && designs.length > 0) {
      event.preventDefault()
      onSelect(designs[0])
    } else if (event.key === 'End' && designs.length > 0) {
      event.preventDefault()
      onSelect(designs[designs.length - 1])
    }
  }

  return (
    <dialog className="design-lightbox" ref={dialog} aria-labelledby="design-preview-title" onCancel={(event) => { event.preventDefault(); onClose() }} onKeyDown={navigate} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="design-lightbox-shell">
        <div className="design-lightbox-top">
          <span className="design-lightbox-brand" lang="en" dir="ltr">RIWAYA <span>/ {reference}</span></span>
          <div className="design-lightbox-tools">
            {fullImageUrl && (
              <a href={fullImageUrl} target="_blank" rel="noopener noreferrer" aria-label={t('designGallery.fullSize')} title={t('designGallery.fullSize')}><Expand aria-hidden="true" size={18} strokeWidth={1.3} /></a>
            )}
            <button type="button" ref={closeButton} onClick={onClose} aria-label={t('common.close')}><X aria-hidden="true" size={21} strokeWidth={1.3} /></button>
          </div>
        </div>
        <div className="design-lightbox-layout">
          <figure className="design-lightbox-art" onTouchStart={(event) => { const point = event.touches[0]; touch.current = { x: point.clientX, y: point.clientY } }} onTouchEnd={(event) => {
            const start = touch.current
            touch.current = null
            if (!start) return
            const point = event.changedTouches[0]
            const x = point.clientX - start.x
            const y = point.clientY - start.y
            if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.4) move((x < 0) === rtl ? 1 : -1)
          }}>
            {fullImageUrl ? (
              <img key={design.id} src={fullImageUrl} alt={t('designGallery.imageAlt', { name, category })} decoding="async" />
            ) : (
              <div className="design-card-placeholder">
                <Link2 size={36} strokeWidth={1.4} />
                <span>{name}</span>
              </div>
            )}
          </figure>
          <div className="design-lightbox-info">
            <div className="design-lightbox-name">
              <p>{category}</p>
              <h2 id="design-preview-title">{name}</h2>
              {description && <p className="design-lightbox-description">{description}</p>}
            </div>
            {design.demoUrl && (
              <a
                className="button button-outline design-lightbox-demo"
                href={design.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink aria-hidden="true" size={16} strokeWidth={1.5} />
                <span>{t('templates.openPreview')}</span>
              </a>
            )}
            <div className="design-lightbox-actions">
              <Link className="button button-gold design-lightbox-choose" to={'/create-invitation?' + new URLSearchParams({ template: design.id }).toString()}>{t('templates.chooseTemplate')}<ArrowUpLeft aria-hidden="true" size={16} strokeWidth={1.3} /></Link>
              <a className="design-lightbox-request" href={whatsapp.toString()} target="_blank" rel="noopener noreferrer" aria-label={t('designGallery.request')} title={t('designGallery.request')}><SocialIcon name="whatsapp" size={22} /></a>
            </div>
            <div className="design-lightbox-pager">
              <button type="button" onClick={() => move(-1)} aria-label={t('designGallery.previous')}>{rtl ? <ChevronRight aria-hidden="true" size={20} /> : <ChevronLeft aria-hidden="true" size={20} />}</button>
              <span role="status" aria-live="polite">{t('designGallery.position', { current: index + 1, total: designs.length })}</span>
              <button type="button" onClick={() => move(1)} aria-label={t('designGallery.next')}>{rtl ? <ChevronLeft aria-hidden="true" size={20} /> : <ChevronRight aria-hidden="true" size={20} />}</button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
