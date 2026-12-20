import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

import { cn } from '@/lib/cn'

interface DropdownProps {
  label: ReactNode
  children: ReactNode
  align?: 'start' | 'end'
}

export function Dropdown({ label, children, align = 'end' }: DropdownProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  return (
    <div ref={containerRef} className="relative">
      <button className="button button-ghost button-sm" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {label}
        <ChevronDown aria-hidden="true" className={cn('transition-transform', open && 'rotate-180')} size={14} />
      </button>
      {open && (
        <div className={cn('absolute top-[calc(100%+0.5rem)] z-30 min-w-44 rounded-card border border-divider bg-surface p-1.5 shadow-card', align === 'end' ? 'end-0' : 'start-0')}>
          {children}
        </div>
      )}
    </div>
  )
}
