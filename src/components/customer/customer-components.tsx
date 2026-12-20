import { CalendarDays, ChevronLeft, Home, LayoutGrid, UserRound } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'

import { Badge, Card, CardContent } from '@/components/ui'
import { SeoMeta } from '@/components/shared'
import { cn } from '@/lib/cn'

export function CustomerPageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  const location = useLocation()
  const crumbs = location.pathname.split('/').filter(Boolean)
  return <><SeoMeta title={title} description={description} /><div className="mb-8 flex flex-col gap-5 border-b border-line pb-7 xl:flex-row xl:items-end xl:justify-between"><div><div className="mb-3 flex flex-wrap items-center gap-1.5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-brand-primary/45"><span>RIWAYA / CUSTOMER</span>{crumbs.slice(1).map((crumb, index) => <span className="inline-flex items-center gap-1.5" key={`${crumb}-${index}`}><ChevronLeft aria-hidden="true" size={12} />{crumb.replaceAll('-', ' ')}</span>)}</div><h1 className="font-display text-4xl text-brand-dark sm:text-5xl">{title}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-brand-primary/60">{description}</p></div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div></>
}

export function CustomerStatCard({ label, value, detail, icon, tone = 'plum' }: { label: string; value: string | number; detail?: string; icon: ReactNode; tone?: 'plum' | 'gold' | 'success' }) {
  return <Card><CardContent className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.1em] text-brand-primary/50">{label}</p><p className="mt-3 font-display text-3xl text-brand-dark">{value}</p>{detail && <p className="mt-2 text-xs text-brand-primary/55">{detail}</p>}</div><span className={cn('grid size-10 place-items-center rounded-full', tone === 'gold' ? 'bg-brand-champagne/45 text-brand-dark' : tone === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-brand-primary/10 text-brand-primary')}>{icon}</span></div></CardContent></Card>
}

export function CustomerStatusBadge({ status }: { status: string }) {
  const { t } = useTranslation()
  const tone = ['published', 'completed', 'paid', 'active', 'attending', 'resolved'].includes(status) ? 'success' : ['cancelled', 'archived', 'declined', 'expired'].includes(status) ? 'muted' : 'gold'
  return <Badge tone={tone as 'success' | 'muted' | 'gold'}>{t(`customer.statuses.${status}`, { defaultValue: status.replaceAll('_', ' ') })}</Badge>
}

export function CustomerTable({ headers, children }: { headers: string[]; children: ReactNode }) {
  return <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-start text-sm"><thead className="bg-ivory/70 text-xs uppercase tracking-[0.08em] text-brand-primary/55"><tr>{headers.map((header) => <th className="px-5 py-4 text-start font-bold" key={header}>{header}</th>)}</tr></thead><tbody className="divide-y divide-line">{children}</tbody></table></div></Card>
}

export function CustomerTableCell({ children, muted = false, className }: { children: ReactNode; muted?: boolean; className?: string }) {
  return <td className={cn('px-5 py-4 align-middle', muted ? 'text-xs text-brand-primary/55' : 'text-brand-dark', className)}>{children}</td>
}

export function CustomerMobileBottomNav() {
  const { t } = useTranslation()
  const items = [{ href: '/dashboard', key: 'dashboard.overview', icon: Home }, { href: '/dashboard/invitations', key: 'dashboard.invitations', icon: LayoutGrid }, { href: '/dashboard/orders', key: 'dashboard.orders', icon: CalendarDays }, { href: '/dashboard/profile', key: 'dashboard.profile', icon: UserRound }]
  return <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-4 rounded-panel border border-brand-champagne/40 bg-brand-dark/95 p-2 shadow-lift backdrop-blur-md lg:hidden" aria-label={t('dashboard.mobileNavigation')}><span className="sr-only">{t('dashboard.mobileNavigation')}</span>{items.map(({ href, key, icon: Icon }) => <NavLink key={href} to={href} end={href === '/dashboard'} className={({ isActive }) => cn('flex min-h-14 flex-col items-center justify-center gap-1 rounded-card px-1 text-[0.62rem] font-bold transition-colors', isActive ? 'bg-brand-champagne text-brand-dark' : 'text-ivory/60 hover:text-ivory')}><Icon aria-hidden="true" size={17} />{t(key)}</NavLink>)}</nav>
}

export function CustomerEmptyAction({ title, description, href, label }: { title: string; description: string; href: string; label: string }) {
  return <div className="rounded-card border border-dashed border-brand-champagne bg-brand-champagne/10 px-6 py-12 text-center"><h2 className="font-display text-3xl text-brand-dark">{title}</h2><p className="mx-auto mt-3 max-w-md text-sm leading-7 text-brand-primary/65">{description}</p><Link className="button button-primary mt-6" to={href}>{label}</Link></div>
}
