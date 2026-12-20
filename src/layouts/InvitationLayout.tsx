import { Heart } from 'lucide-react'
import { Link, Outlet } from 'react-router'

import { BrandMark } from '@/components/shared'

export function InvitationLayout() {
  return (
    <div className="min-h-screen bg-brand-dark text-ivory">
      <header className="absolute inset-x-0 top-0 z-10">
        <div className="container-shell flex h-20 items-center justify-between">
          <BrandMark light compact />
          <Link className="text-xs font-bold tracking-[0.12em] text-ivory/50 transition-colors hover:text-brand-champagne" to="/">
            <Heart aria-hidden="true" className="me-1 inline-block" size={13} />
            RIWAYA
          </Link>
        </div>
      </header>
      <Outlet />
    </div>
  )
}
