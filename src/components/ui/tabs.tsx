import { useState, type ReactNode } from 'react'

import { cn } from '@/lib/cn'

export interface TabItem {
  id: string
  label: string
  content: ReactNode
}

interface TabsProps {
  items: TabItem[]
  defaultTab?: string
}

export function Tabs({ items, defaultTab }: TabsProps) {
  const [activeTab, setActiveTab] = useState(defaultTab ?? items[0]?.id)
  const activeItem = items.find((item) => item.id === activeTab) ?? items[0]

  if (!activeItem) return null

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto border-b border-divider" role="tablist">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === activeItem.id}
            className={cn('tabs-trigger whitespace-nowrap border-b-2 px-4 py-3 text-sm font-bold transition-colors', item.id === activeItem.id ? 'border-brand-gold text-content' : 'border-transparent text-muted hover:text-content')}
            onClick={() => setActiveTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="pt-6" role="tabpanel">
        {activeItem.content}
      </div>
    </div>
  )
}
