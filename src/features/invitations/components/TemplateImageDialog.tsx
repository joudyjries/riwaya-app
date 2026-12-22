import { useEffect, useRef, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { GalleryDesign } from '@/features/templates/gallery-designs'
import { getLocalizedText } from '@/lib/localization'
import { ResponsiveImage } from '@/components/shared/responsive-image'
import { galleryImageSources } from '@/features/templates/image-sources'

export function TemplateImageDialog({ design, onClose }: { design: GalleryDesign; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    const origin = document.activeElement instanceof HTMLElement ? document.activeElement : null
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
      if (origin?.isConnected) origin.focus({ preventScroll: true })
    }
  }, [])

  function keepFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return
    const targets = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex="0"]'))
    const first = targets[0]
    const last = targets[targets.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  return (
    <dialog className="wizard-image-dialog" ref={dialog} aria-labelledby="wizard-image-dialog-title" onKeyDown={keepFocus} onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.currentTarget === event.target) onClose() }}>
      <header><div><span dir="ltr">{design.reference}</span><h2 id="wizard-image-dialog-title">{getLocalizedText(design.name, i18n.language)}</h2></div><button ref={closeButton} type="button" aria-label={t('common.close')} onClick={onClose}><X aria-hidden="true" size={20} /></button></header>
      <div className="wizard-image-dialog-scroll" tabIndex={0} role="region" aria-label={t('wizard.imagePreview.originalImage')}>
        <ResponsiveImage {...galleryImageSources(design, 'full')} sizes="(min-width: 768px) 704px, calc(100vw - 3rem)" width={design.width} height={design.height} alt={getLocalizedText(design.name, i18n.language)} defer={false} />
      </div>
    </dialog>
  )
}

