import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/cn'

type ToastTone = 'success' | 'info' | 'warning'

interface ToastProps {
  tone?: ToastTone
  title: string
  description?: string
  onClose?: () => void
  action?: ReactNode
}

export function Toast({ tone = 'info', title, description, onClose, action }: ToastProps) {
  const { t } = useTranslation()
  const icons = {
    success: <CheckCircle2 className="text-emerald-700" size={18} />,
    info: <Info className="text-content" size={18} />,
    warning: <TriangleAlert className="text-amber-700" size={18} />,
  }

  return (
    <div className={cn('flex w-full max-w-sm items-start gap-3 rounded-card border bg-surface p-4 shadow-card', tone === 'success' && 'border-emerald-200', tone === 'info' && 'border-brand-champagne', tone === 'warning' && 'border-amber-200')} role="status">
      <span className="mt-0.5 shrink-0">{icons[tone]}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-heading">{title}</p>
        {description && <p className="mt-1 text-xs leading-5 text-muted">{description}</p>}
        {action && <div className="mt-3">{action}</div>}
      </div>
      {onClose && (
        <button className="icon-button size-7 shrink-0" type="button" onClick={onClose} aria-label={t('common.closeNotification')}>
          <X aria-hidden="true" size={15} />
        </button>
      )}
    </div>
  )
}
