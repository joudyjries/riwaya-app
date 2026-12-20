import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'

interface DrawerProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  side?: 'start' | 'end'
  mobileBottom?: boolean
}

export function Drawer({ open, onClose, title, children, side = 'end', mobileBottom = false }: DrawerProps) {
  const { t } = useTranslation()

  useEffect(() => {
    if (!open) return undefined

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose, open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 bg-brand-dark/50 backdrop-blur-sm" role="presentation" onMouseDown={onClose}>
      <aside
        className={cn(
          'absolute bg-surface p-5 shadow-lift sm:p-7',
          mobileBottom
            ? 'inset-x-0 bottom-0 top-auto max-h-[88vh] w-full overflow-y-auto rounded-t-panel sm:inset-y-0 sm:top-0 sm:max-h-none sm:w-[min(88vw,24rem)] sm:rounded-none'
            : 'inset-y-0 w-[min(88vw,24rem)]',
          side === 'end' ? 'end-0' : 'start-0',
        )}
        aria-modal="true"
        aria-label={title}
        role="dialog"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mb-8 flex items-center justify-between">
          <h2 className="font-display text-2xl text-heading">{title}</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label={t('common.close')}>
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        {children}
      </aside>
    </div>,
    document.body,
  )
}
