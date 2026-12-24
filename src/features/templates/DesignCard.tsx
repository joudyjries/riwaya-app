import { Expand, ExternalLink, Link2 } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { publicTemplateReference, resolvePublicTemplateImage } from '@/services/public-templates.service'
import type { PublicTemplateRecord } from '../../../packages/shared/src/templates'
import './design-gallery.css'

export function DesignCard({ design, to, modalEntry = false }: { design: PublicTemplateRecord; to: string; modalEntry?: boolean }) {
  const { t, i18n } = useTranslation()
  const isArabic = i18n.language.startsWith('ar')
  const name = isArabic ? design.nameAr : design.nameEn
  const category = isArabic ? design.categoryNameAr : design.categoryNameEn
  const reference = publicTemplateReference(design)
  const imageUrl = resolvePublicTemplateImage(design.previewImage, 'card')
  const linkState = modalEntry ? { galleryModal: true } : undefined

  return (
    <div className="design-card">
      <Link className="design-card-art-link" to={to} state={linkState} preventScrollReset={modalEntry} aria-label={t('designGallery.preview', { name })}>
        <div className="design-card-art">
          {imageUrl ? (
            <img src={imageUrl} alt={t('designGallery.imageAlt', { name, category })} loading="lazy" decoding="async" />
          ) : (
            <div className="design-card-placeholder">
              <Link2 size={28} strokeWidth={1.4} />
              <span>{name}</span>
            </div>
          )}
          <span className="design-card-open" aria-hidden="true"><Expand size={17} strokeWidth={1.3} /></span>
        </div>
      </Link>
      <div className="design-card-caption">
        <Link className="design-card-title-link" to={to} state={linkState} preventScrollReset={modalEntry}>
          <p>{category}</p>
          <h3>{name}</h3>
        </Link>
        {design.demoUrl ? (
          <a
            className="design-card-demo"
            href={design.demoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={13} strokeWidth={1.7} aria-hidden="true" />
            <span>{t('templates.openPreview')}</span>
          </a>
        ) : (
          <span className="design-card-reference" dir="ltr">{reference}</span>
        )}
      </div>
    </div>
  )
}
