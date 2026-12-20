import type { ReactNode } from 'react'

interface SectionHeadingProps {
  eyebrow: string
  title: string
  description?: string
  action?: ReactNode
  align?: 'start' | 'center'
}

export function SectionHeading({ eyebrow, title, description, action, align = 'start' }: SectionHeadingProps) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="section-title">{title}</h2>
      {description && <p className="section-copy mt-5">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
