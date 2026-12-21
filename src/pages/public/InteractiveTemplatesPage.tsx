import { useMemo, useState } from 'react'
import { Heart, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { templateCategories, templateColors, templateStyles } from '@/features/templates/data'
import { useFavoritesStore } from '@/stores/favorites.store'
import { getTemplates, type TemplatePriceFilter, type TemplateSort } from '@/services/templates.service'
import type { TemplateCategory, TemplateStatus, TemplateStyle } from '@/types/template'
import { Drawer, EmptyState, Input, Select, Skeleton } from '@/components/ui'
import { SectionHeading, SeoMeta, TemplateCard } from '@/components/shared'

const statuses: Array<{ value: TemplateStatus; labelKey: string }> = [
  { value: 'ready', labelKey: 'templates.status.ready' },
  { value: 'on_demand', labelKey: 'templates.status.onDemand' },
  { value: 'coming_soon', labelKey: 'templates.status.comingSoon' },
]

const prices: Array<{ value: TemplatePriceFilter; labelKey: string }> = [
  { value: 'any', labelKey: 'templates.filters.anyPrice' },
  { value: 'under_200', labelKey: 'templates.filters.under200' },
  { value: 'between_200_500', labelKey: 'templates.filters.between200500' },
  { value: 'custom', labelKey: 'templates.filters.customPrice' },
]

export default function InteractiveTemplatesPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const favoriteIds = useFavoritesStore((state) => state.favoriteIds)
  const search = searchParams.get('q') ?? ''
  const category = searchParams.get('category') as TemplateCategory | null
  const color = searchParams.get('color') ?? ''
  const style = searchParams.get('style') as TemplateStyle | null
  const price = (searchParams.get('price') as TemplatePriceFilter | null) ?? 'any'
  const status = searchParams.get('status') as TemplateStatus | null
  const sort = (searchParams.get('sort') as TemplateSort | null) ?? 'newest'
  const favoritesOnly = searchParams.get('favorites') === '1'

  const filters = useMemo(() => ({ search, category: category ?? undefined, color: color || undefined, style: style ?? undefined, price, status: status ?? undefined, sort }), [category, color, price, search, sort, status, style])
  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } = useInfiniteQuery({
    queryKey: ['templates', filters, favoritesOnly],
    queryFn: ({ pageParam }) => getTemplates({ ...filters, page: pageParam, pageSize: favoritesOnly ? 50 : 6 }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.hasNextPage ? lastPage.page + 1 : undefined,
  })

  const allItems = data?.pages.flatMap((page) => page.items) ?? []
  const items = favoritesOnly ? allItems.filter((template) => favoriteIds.includes(template.id)) : allItems
  const resultCount = favoritesOnly ? items.length : data?.pages[0]?.total ?? 0

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'any') next.delete(key)
    else next.set(key, value)
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  const resetFilters = () => {
    setSearchParams({}, { replace: true })
    setFiltersOpen(false)
  }

  const filterPanel = (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <Select label={t('templates.filters.category')} options={[{ value: '', label: t('templates.allCategories') }, ...templateCategories.map((item) => ({ value: item.id, label: t(item.labelKey) }))]} value={category ?? ''} onChange={(event) => setFilter('category', event.target.value)} />
      <Select label={t('templates.filters.color')} options={[{ value: '', label: t('templates.filters.allColors') }, ...templateColors.map((item) => ({ value: item.id, label: t(item.labelKey) }))]} value={color} onChange={(event) => setFilter('color', event.target.value)} />
      <Select label={t('templates.filters.style')} options={[{ value: '', label: t('templates.filters.allStyles') }, ...templateStyles.map((item) => ({ value: item.id, label: t(item.labelKey) }))]} value={style ?? ''} onChange={(event) => setFilter('style', event.target.value)} />
      <Select label={t('templates.filters.price')} options={prices.map((item) => ({ value: item.value, label: t(item.labelKey) }))} value={price} onChange={(event) => setFilter('price', event.target.value)} />
      <Select label={t('templates.filters.status')} options={[{ value: '', label: t('templates.filters.allStatuses') }, ...statuses.map((item) => ({ value: item.value, label: t(item.labelKey) }))]} value={status ?? ''} onChange={(event) => setFilter('status', event.target.value)} />
    </div>
  )

  return (
    <>
      <SeoMeta title={t('navigation.templates')} description={t('templates.description')} />
      <section className="page-shell">
        <div className="container-shell">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading eyebrow={t('templates.eyebrow')} title={t('templates.title')} description={t('templates.description')} />
            <button className={`button ${favoritesOnly ? 'button-gold' : 'button-outline'} self-start lg:self-end`} type="button" onClick={() => setFilter('favorites', favoritesOnly ? '' : '1')}>
              <Heart aria-hidden="true" fill={favoritesOnly ? 'currentColor' : 'none'} size={16} />
              {t('templates.favorites')}
            </button>
          </div>

          <div className="mt-12 rounded-card border border-divider bg-surface p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
              <label className="relative block flex-1">
                <span className="sr-only">{t('templates.searchPlaceholder')}</span>
                <Search aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted" size={17} />
                <Input className="ps-11" value={search} onChange={(event) => setFilter('q', event.target.value)} placeholder={t('templates.searchPlaceholder')} aria-label={t('templates.searchPlaceholder')} />
              </label>
              <div className="grid gap-4 sm:grid-cols-2 lg:w-[27rem]">
                <Select label={t('templates.filters.sort')} options={[{ value: 'newest', label: t('templates.filters.newest') }, { value: 'price_asc', label: t('templates.filters.priceLow') }, { value: 'price_desc', label: t('templates.filters.priceHigh') }]} value={sort} onChange={(event) => setFilter('sort', event.target.value)} />
                <button className="button button-outline w-full" type="button" onClick={() => setFiltersOpen(true)}><SlidersHorizontal aria-hidden="true" size={16} />{t('templates.filters.open')}</button>
              </div>
            </div>
            <div className="mt-5 hidden border-t border-divider pt-5 lg:block">{filterPanel}</div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4 text-xs text-muted">
              <span>{t('templates.resultCount', { count: resultCount })}</span>
              <button className="inline-flex items-center gap-2 font-bold text-content transition-colors hover:text-brand-gold" type="button" onClick={resetFilters}><RotateCcw aria-hidden="true" size={14} />{t('templates.resetFilters')}</button>
            </div>
          </div>

          {isLoading ? (
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="aspect-[0.94]" />)}</div>
          ) : items.length ? (
            <>
              <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{items.map((template) => <TemplateCard key={template.id} template={template} />)}</div>
              {hasNextPage && !favoritesOnly && <div className="mt-10 flex justify-center"><button className="button button-outline" type="button" onClick={() => { void fetchNextPage() }} disabled={isFetchingNextPage}>{isFetchingNextPage ? t('common.loading') : t('templates.loadMore')}</button></div>}
            </>
          ) : (
            <div className="mt-10"><EmptyState title={favoritesOnly ? t('templates.emptyFavorites') : t('templates.noResults')} description={favoritesOnly ? t('templates.emptyFavoritesDescription') : t('templates.noResultsDescription')} action={favoritesOnly ? <button className="button button-outline" type="button" onClick={() => setFilter('favorites', '')}>{t('templates.showAll')}</button> : undefined} /></div>
          )}
        </div>
      </section>
      <Drawer mobileBottom open={filtersOpen} onClose={() => setFiltersOpen(false)} title={t('templates.filters.title')}>
        <div className="space-y-5">{filterPanel}<button className="button button-primary w-full" type="button" onClick={() => setFiltersOpen(false)}>{t('templates.filters.apply')}</button></div>
      </Drawer>
    </>
  )
}
