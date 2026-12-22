import { Expand } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { getLocalizedText } from '@/lib/localization'
import { ResponsiveImage } from '@/components/shared/responsive-image'
import { galleryImageSources } from './image-sources'
import type { GalleryDesign } from './gallery-designs'
import './design-gallery.css'

export function DesignCard({ design, to, modalEntry = false, imageSizes }: { design: GalleryDesign; to: string; modalEntry?: boolean; imageSizes?: string }) {
  const { t, i18n } = useTranslation()
  const name = getLocalizedText(design.name, i18n.language)
  const category = t('designGallery.categories.' + design.category)

  return (
    <Link className="design-card" to={to} state={modalEntry ? { galleryModal: true } : undefined} preventScrollReset={modalEntry} aria-label={t('designGallery.preview', { name })}>
      <div className="design-card-art">
        <ResponsiveImage {...galleryImageSources(design)} sizes={imageSizes ?? "(min-width: 1024px) 360px, (min-width: 640px) 240px, 46vw"} width={design.width} height={design.height} alt={t('designGallery.imageAlt', { name, category })} />
        <span className="design-card-open" aria-hidden="true"><Expand size={17} strokeWidth={1.3} /></span>
      </div>
      <div className="design-card-caption">
        <div><p>{category}</p><h3>{name}</h3></div>
        <span className="design-card-reference" dir="ltr">{design.reference}</span>
      </div>
    </Link>
  )
}
