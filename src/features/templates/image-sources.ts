import type { GalleryDesign } from './gallery-designs'

export function galleryImageSources(design: GalleryDesign, view: 'card' | 'preview' | 'full' = 'card') {
  const candidates = view === 'card' ? [240, 360, 480] : view === 'preview' ? [360, 720] : [360, 720, 'full'] as const
  const sourceSet = (format: string) => candidates.map((size) => design.image + '-' + size + '.' + format + ' ' + (size === 'full' ? design.width : size) + 'w').join(', ')
  return {
    src: design.image + (view === 'card' ? '-360.webp' : view === 'full' ? '-full.webp' : '-720.webp'),
    srcSet: sourceSet('webp'),
    avifSrcSet: sourceSet('avif'),
  }
}

