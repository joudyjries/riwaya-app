import { Link } from 'react-router'

import { cn } from '@/lib/cn'

interface BrandMarkProps {
  light?: boolean
  compact?: boolean
  className?: string
}

export function BrandMark({ light = false, compact = false, className }: BrandMarkProps) {
  return (
    <Link className={cn('brand-mark', light && 'brand-mark-light', className)} to="/" aria-label="رِواية | RIWAYA">
      <img src="/riwaya-crest.svg" alt="" width={compact ? 40 : 54} height={compact ? 40 : 54} />
      {!compact && (
        <span>
          <span className="brand-mark-latin" lang="en" dir="ltr">RIWAYA</span>
          <span className="brand-mark-arabic" lang="ar" dir="rtl">رِواية</span>
        </span>
      )}
    </Link>
  )
}
