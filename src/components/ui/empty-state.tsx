import { Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-card border border-dashed border-brand-champagne bg-brand-champagne/10 px-6 py-14 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-champagne/35 text-content">
        <Sparkles aria-hidden="true" size={20} />
      </span>
      <h2 className="mt-5 font-display text-3xl text-heading">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
