import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/cn'

type BadgeTone = 'gold' | 'plum' | 'muted' | 'success'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  children: ReactNode
}

export function Badge({ className, tone = 'gold', children, ...props }: BadgeProps) {
  const tones: Record<BadgeTone, string> = {
    gold: 'border-brand-champagne bg-brand-champagne/25 text-heading',
    plum: 'border-divider bg-brand-gold/10 text-content',
    muted: 'border-divider bg-canvas text-muted',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  }

  return (
    <span className={cn('inline-flex items-center rounded-pill border px-3 py-1 text-[0.68rem] font-bold', tones[tone], className)} {...props}>
      {children}
    </span>
  )
}
