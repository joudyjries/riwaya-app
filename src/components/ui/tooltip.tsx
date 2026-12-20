import type { ReactNode } from 'react'

interface TooltipProps {
  label: string
  children: ReactNode
}

export function Tooltip({ label, children }: TooltipProps) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span className="pointer-events-none absolute bottom-[calc(100%+0.5rem)] start-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-brand-dark px-2.5 py-1.5 text-xs text-ivory shadow-card group-hover:block group-focus-within:block" role="tooltip">
        {label}
      </span>
    </span>
  )
}
