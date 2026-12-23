import { useEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
export function AccountDialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), { t } = useTranslation('accountAuth')
  useEffect(() => { const dialog = ref.current!; const focus = document.activeElement as HTMLElement | null, overflow = document.body.style.overflow; dialog.showModal(); document.body.style.overflow = 'hidden'; return () => { dialog.close(); document.body.style.overflow = overflow; if (focus?.isConnected) focus.focus() } }, [])
  return <dialog ref={ref} className="ra-customer-sheet" aria-label={title} onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}><button className="ra-dialog-close" type="button" onClick={onClose}>{t('cancel')}</button><h2>{title}</h2>{children}</dialog>
}
