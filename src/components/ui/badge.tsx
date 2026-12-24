import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/cn'

type BadgeTone = 'gold' | 'plum' | 'muted' | 'success'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  children: ReactNode
}

export function Badge({ className, tone = 'gold', children, ...props }: BadgeProps) {
  const tones: Record<BadgeTone, string> = {
    gold: 'border-[#e6c68a] bg-[#fceac7] text-[#241230]',
    plum: 'border-brand-champagne/35 bg-[#41274f] text-[#fff7ea]',
    muted: 'border-divider bg-surface text-muted',
    success: 'border-[#a7c496] bg-[#e6efdf] text-[#2e4a24]',
  }

  return (
    <span className={cn('inline-flex items-center rounded-pill border px-3 py-1 text-[0.68rem] font-bold', tones[tone], className)} {...props}>
      {children}
    </span>
  )
}
