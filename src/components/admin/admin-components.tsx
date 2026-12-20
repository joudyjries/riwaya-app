import { Bell, ChevronLeft, Download, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'

import { Badge, Button, Card, CardContent, Input, Select } from '@/components/ui'
import { SeoMeta } from '@/components/shared'
import { cn } from '@/lib/cn'

export function AdminPageHeader({ title, description, eyebrow, actions, titleKey, descriptionKey }: { title?: string; description?: string; eyebrow?: string; actions?: ReactNode; titleKey?: string; descriptionKey?: string }) {
  const { t } = useTranslation()
  const location = useLocation()
  const resolvedTitle = title ?? (titleKey ? t(titleKey) : t('admin.title'))
  const resolvedDescription = description ?? (descriptionKey ? t(descriptionKey) : t('admin.description'))
  const crumbs = location.pathname.split('/').filter(Boolean)

  return (
    <>
      <SeoMeta title={resolvedTitle} description={resolvedDescription} />
      <div className="mb-8 flex flex-col gap-5 border-b border-line pb-7 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-brand-primary/45">
            <span>RIWAYA</span>
            {crumbs.slice(1).map((crumb, index) => <span className="inline-flex items-center gap-1.5" key={`${crumb}-${index}`}><ChevronLeft aria-hidden="true" size={12} />{crumb.replaceAll('-', ' ')}</span>)}
          </div>
          {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-brand-gold">{eyebrow}</p>}
          <h1 className="font-display text-4xl text-brand-dark sm:text-5xl">{resolvedTitle}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-brand-primary/60">{resolvedDescription}</p>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </>
  )
}

export function AdminDemoBadge() {
  const { t } = useTranslation()
  return <Badge tone="gold">{t('admin.demoData')}</Badge>
}

export function AdminStatCard({ label, value, detail, icon, tone = 'plum' }: { label: string; value: string | number; detail?: string; icon: ReactNode; tone?: 'plum' | 'gold' | 'success' }) {
  return (
    <Card className="relative overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-primary/50">{label}</p>
            <p className="mt-3 font-display text-3xl text-brand-dark">{value}</p>
            {detail && <p className="mt-2 text-xs text-brand-primary/55">{detail}</p>}
          </div>
          <span className={cn('grid size-10 place-items-center rounded-full', tone === 'gold' ? 'bg-brand-champagne/45 text-brand-dark' : tone === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-brand-primary/10 text-brand-primary')}>{icon}</span>
        </div>
      </CardContent>
    </Card>
  )
}

export function AdminToolbar({ search, onSearch, searchPlaceholder, children, onExport, onAdd, addLabel }: { search?: string; onSearch?: (value: string) => void; searchPlaceholder?: string; children?: ReactNode; onExport?: () => void; onAdd?: () => void; addLabel?: string }) {
  const { t } = useTranslation()
  return (
    <div className="mb-5 flex flex-col gap-3 rounded-card border border-line bg-paper p-3 sm:flex-row sm:items-center sm:flex-wrap">
      {onSearch && <div className="min-w-0 flex-1 sm:min-w-64"><Input value={search} onChange={(event) => onSearch(event.target.value)} placeholder={searchPlaceholder ?? t('admin.search')} aria-label={searchPlaceholder ?? t('admin.search')} className="h-11" /></div>}
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      <div className="flex gap-2 sm:ms-auto">
        {onExport && <Button variant="outline" size="sm" onClick={onExport} leadingIcon={<Download aria-hidden="true" size={15} />}>{t('admin.export')}</Button>}
        {onAdd && <Button variant="gold" size="sm" onClick={onAdd} leadingIcon={<Plus aria-hidden="true" size={15} />}>{addLabel ?? t('admin.add')}</Button>}
      </div>
    </div>
  )
}

export function AdminStatusBadge({ status }: { status: string }) {
  const { t } = useTranslation()
  const tone = ['published', 'completed', 'paid', 'active', 'attending', 'ready'].includes(status) ? 'success' : ['cancelled', 'archived', 'declined', 'failed', 'suspended'].includes(status) ? 'muted' : 'gold'
  const label = t(`admin.statuses.${status}`, { defaultValue: status.replaceAll('_', ' ') })
  return <Badge tone={tone as 'success' | 'muted' | 'gold'}>{label}</Badge>
}

export function AdminTable({ children, headers, empty }: { children: ReactNode; headers: string[]; empty?: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        {empty ? empty : <table className="w-full min-w-[760px] text-start text-sm"><thead className="bg-ivory/70 text-xs uppercase tracking-[0.08em] text-brand-primary/55"><tr>{headers.map((header) => <th className="px-5 py-4 text-start font-bold" key={header}>{header}</th>)}</tr></thead><tbody className="divide-y divide-line">{children}</tbody></table>}
      </div>
    </Card>
  )
}

export function AdminTableCell({ children, muted = false, className }: { children: ReactNode; muted?: boolean; className?: string }) {
  return <td className={cn('px-5 py-4 align-middle', muted ? 'text-xs text-brand-primary/55' : 'text-brand-dark', className)}>{children}</td>
}

export function AdminPagination({ page, totalPages, onPageChange }: { page: number; totalPages: number; onPageChange: (page: number) => void }) {
  const { t } = useTranslation()
  if (totalPages <= 1) return null
  return <div className="mt-4 flex items-center justify-between gap-3 text-xs text-brand-primary/60"><span>{t('admin.pageOf', { page, total: totalPages })}</span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>{t('admin.previous')}</Button><Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>{t('admin.next')}</Button></div></div>
}

export function AdminSelectFilter({ value, onChange, options, label }: { value?: string; onChange: (value: string) => void; options: Array<{ value: string; label: string }>; label?: string }) {
  return <Select aria-label={label} value={value ?? ''} onChange={(event) => onChange(event.target.value)} options={[{ value: '', label: label ?? '—' }, ...options]} className="h-10 min-w-32 bg-ivory" />
}

export function AdminSectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display text-2xl text-brand-dark">{title}</h2>{action}</div>
}

export function AdminSearchHint() {
  const { t } = useTranslation()
  return <span className="hidden items-center gap-2 text-xs text-brand-primary/45 xl:flex"><Search aria-hidden="true" size={14} />{t('admin.searchHint')}</span>
}

export function AdminFilterIcon() {
  return <SlidersHorizontal aria-hidden="true" size={15} />
}

export function AdminNotificationIcon({ count }: { count: number }) {
  return <span className="relative inline-flex"><Bell aria-hidden="true" size={18} />{count > 0 && <span className="absolute -end-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-brand-gold text-[0.55rem] font-bold text-brand-dark">{count}</span>}</span>
}

