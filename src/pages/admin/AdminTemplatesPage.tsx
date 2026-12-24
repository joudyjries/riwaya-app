import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  CheckSquare,
  Clock3,
  ExternalLink,
  Eye,
  EyeOff,
  FileUp,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { formatMoney } from '@/config/currency'
import { AdminPagination } from '@/components/admin/admin-components'
import { SeoMeta } from '@/components/shared'
import { Badge, Button, EmptyState, Modal, Select, Skeleton, Toast } from '@/components/ui'
import { authKey } from '@/features/auth/auth-hooks'
import { TemplateBulkImportModal } from '@/features/admin/TemplateBulkImportModal'
import { TemplateEditorModal } from '@/features/admin/TemplateEditorModal'
import { adminTemplatesApi } from '@/services/admin-templates.service'
import { ApiClientError } from '@/services/api/client'
import type {
  AdminTemplateCreateInput,
  AdminTemplatePatchInput,
  AdminTemplateRecord,
  AdminTemplateSortOption,
  TemplateReadinessStatus,
} from '../../../packages/shared/src/templates'

export default function AdminTemplatesPage() {
  const { t, i18n } = useTranslation()
  const { t: tAuth } = useTranslation('accountAuth')
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''

  const [category, setCategory] = useState('')
  const [status, setStatus] = useState<TemplateReadinessStatus | ''>('')
  const [published, setPublished] = useState<'true' | 'false' | ''>('')
  const [sort, setSort] = useState<AdminTemplateSortOption>('sort_order')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<AdminTemplateRecord | null>(null)
  const [focusDemoLink, setFocusDemoLink] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [editorError, setEditorError] = useState<string | null>(null)
  const [zoomedImage, setZoomedImage] = useState<{ src: string; title: string; subtitle: string } | null>(null)
  const [toast, setToast] = useState<{ tone: 'success' | 'warning' | 'info'; message: string } | null>(null)

  const updateSearch = (value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set('search', value)
    else next.delete('search')
    setSearchParams(next, { replace: true })
    setPage(1)
  }

  const query = useQuery({
    queryKey: ['admin-templates', search, category, status, published, sort, page, pageSize],
    queryFn: ({ signal }) =>
      adminTemplatesApi.list(
        {
          search,
          category,
          status,
          published,
          sort,
          page,
          pageSize,
        },
        signal,
      ),
    retry: false,
  })

  const items = useMemo(() => query.data?.items ?? [], [query.data])
  const categories = useMemo(() => query.data?.categories ?? [], [query.data])
  const summary = query.data?.summary ?? { total: 0, ready: 0, comingSoon: 0, published: 0, hidden: 0, featured: 0 }
  const isArabic = i18n.language.startsWith('ar')

  const resolveErrorText = (failure: unknown) => {
    if (failure instanceof ApiClientError) {
      if (failure.status === 401) void queryClient.invalidateQueries({ queryKey: authKey })
      return tAuth(`errors.${failure.code}`, { defaultValue: failure.message })
    }
    return tAuth('network')
  }

  const refreshList = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-templates'] }),
      queryClient.invalidateQueries({ queryKey: ['public-templates'] }),
    ])

  const allOnPageSelected = items.length > 0 && items.every((item) => selectedIds.includes(item.id))

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      const pageIdSet = new Set(items.map((item) => item.id))
      setSelectedIds((current) => current.filter((id) => !pageIdSet.has(id)))
    } else {
      setSelectedIds((current) => [...new Set([...current, ...items.map((item) => item.id)])])
    }
  }

  const toggleSelectOne = (id: string) => {
    setSelectedIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]))
  }

  const openCreateModal = () => {
    setEditing(null)
    setFocusDemoLink(false)
    setEditorError(null)
    setEditorOpen(true)
  }

  const openEditModal = (template: AdminTemplateRecord, focusDemo = false) => {
    setEditing(template)
    setFocusDemoLink(focusDemo)
    setEditorError(null)
    setEditorOpen(true)
  }

  const handleCreate = async (input: AdminTemplateCreateInput) => {
    setSaving(true)
    setEditorError(null)
    try {
      await adminTemplatesApi.create(input)
      await refreshList()
      setEditorOpen(false)
      setEditing(null)
      setToast({ tone: 'success', message: t('admin.templatesManager.createdReal') })
    } catch (failure) {
      setEditorError(resolveErrorText(failure))
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (id: string, patch: AdminTemplatePatchInput) => {
    setSaving(true)
    setEditorError(null)
    try {
      await adminTemplatesApi.update(id, patch)
      await refreshList()
      setEditorOpen(false)
      setEditing(null)
      setToast({ tone: 'success', message: t('admin.templatesManager.savedReal') })
    } catch (failure) {
      setEditorError(resolveErrorText(failure))
    } finally {
      setSaving(false)
    }
  }

  const handleQuickPatch = async (template: AdminTemplateRecord, patch: AdminTemplatePatchInput, successMessage: string) => {
    setBusyId(template.id)
    try {
      await adminTemplatesApi.update(template.id, patch)
      await refreshList()
      setToast({ tone: 'success', message: successMessage })
    } catch (failure) {
      setToast({ tone: 'warning', message: resolveErrorText(failure) })
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (template: AdminTemplateRecord) => {
    const label = isArabic ? template.nameAr : template.nameEn
    if (!window.confirm(t('admin.templatesManager.confirmDeleteReal', { name: label }))) return
    setBusyId(template.id)
    try {
      await adminTemplatesApi.remove(template.id)
      setSelectedIds((current) => current.filter((id) => id !== template.id))
      await refreshList()
      setToast({ tone: 'success', message: t('admin.templatesManager.deletedReal') })
    } catch (failure) {
      setToast({ tone: 'warning', message: resolveErrorText(failure) })
    } finally {
      setBusyId(null)
    }
  }

  const handleBulkPublish = async (nextPublished: boolean) => {
    if (selectedIds.length === 0) return
    setBulkBusy(true)
    try {
      const result = await adminTemplatesApi.bulkPublish(selectedIds, nextPublished)
      setSelectedIds([])
      await refreshList()
      setToast({ tone: 'success', message: t('admin.templatesManager.bulkVisibilityUpdated', { count: result.updated }) })
    } catch (failure) {
      setToast({ tone: 'warning', message: resolveErrorText(failure) })
    } finally {
      setBulkBusy(false)
    }
  }

  const categoryOptions = useMemo(
    () => [
      { value: '', label: t('admin.templatesManager.allCategories') },
      ...categories.map((item) => ({ value: item.id, label: isArabic ? item.nameAr : item.nameEn })),
    ],
    [categories, isArabic, t],
  )

  const readinessOptions = useMemo(
    () => [
      { value: '', label: t('admin.templatesManager.allReadiness') },
      { value: 'ready', label: t('admin.templatesManager.ready') },
      { value: 'coming_soon', label: t('admin.templatesManager.comingSoon') },
    ],
    [t],
  )

  const visibilityOptions = useMemo(
    () => [
      { value: '', label: t('admin.templatesManager.allVisibility') },
      { value: 'true', label: t('admin.templatesManager.visibleOnly') },
      { value: 'false', label: t('admin.templatesManager.hiddenOnly') },
    ],
    [t],
  )

  const sortOptions = useMemo(
    () => [
      { value: 'sort_order', label: t('admin.templatesManager.sortOrder') },
      { value: 'newest', label: t('admin.templatesManager.sortNewest') },
      { value: 'updated', label: t('admin.templatesManager.sortUpdated') },
      { value: 'price_asc', label: t('admin.templatesManager.sortPriceAsc') },
      { value: 'price_desc', label: t('admin.templatesManager.sortPriceDesc') },
      { value: 'name', label: t('admin.templatesManager.sortName') },
    ],
    [t],
  )

  const pageSizeOptions = useMemo(
    () => [20, 50, 100].map((value) => ({ value: String(value), label: t('admin.templatesManager.perPage', { count: value }) })),
    [t],
  )

  const mediaModeLabel = (template: AdminTemplateRecord) => {
    if (template.previewImage && template.demoUrl) return t('admin.templatesManager.modeBoth')
    if (template.demoUrl) return t('admin.templatesManager.modeLinkOnly')
    return t('admin.templatesManager.modeImageOnly')
  }

  const formatUpdatedDate = (iso: string) => {
    const timestamp = Date.parse(iso)
    if (Number.isNaN(timestamp)) return iso
    return new Date(timestamp).toLocaleDateString(isArabic ? 'ar-SY' : 'en-GB')
  }

  return (
    <div className="aw-templates-page">
      <SeoMeta title={t('admin.templates')} description={t('admin.templatesManager.subtitle')} />

      <div className="aw-top-strip">
        <div className="aw-top-title">
          <h1>{t('admin.templates')}</h1>
        </div>

        <div className="aw-kpi-strip">
          <div className="aw-kpi-chip aw-kpi-chip--featured">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><LayoutGrid size={11} /></span>
              <span>{t('admin.templatesManager.totalTemplates')}</span>
            </span>
            <strong className="cw-number">{summary.total}</strong>
          </div>
          <div className="aw-kpi-chip" data-tone="success">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><CheckCircle2 size={11} /></span>
              <span>{t('admin.templatesManager.readyCount')}</span>
            </span>
            <strong className="cw-number">{summary.ready}</strong>
          </div>
          <div className="aw-kpi-chip">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><Clock3 size={11} /></span>
              <span>{t('admin.templatesManager.comingSoonCount')}</span>
            </span>
            <strong className="cw-number">{summary.comingSoon}</strong>
          </div>
          <div className="aw-kpi-chip" data-tone="success">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><Eye size={11} /></span>
              <span>{t('admin.templatesManager.publishedCount')}</span>
            </span>
            <strong className="cw-number">{summary.published}</strong>
          </div>
          <div className="aw-kpi-chip">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><EyeOff size={11} /></span>
              <span>{t('admin.templatesManager.hiddenCount')}</span>
            </span>
            <strong className="cw-number">{summary.hidden}</strong>
          </div>
        </div>

        <div className="aw-top-actions">
          <button
            type="button"
            className="cw-button cw-button--outline"
            onClick={() => setImportOpen(true)}
          >
            <FileUp size={13} />
            <span>{t('admin.templatesManager.bulkImport')}</span>
          </button>
          <button
            type="button"
            className="cw-button cw-button--gold"
            onClick={openCreateModal}
          >
            <Plus size={13} />
            <span>{t('admin.addTemplate')}</span>
          </button>
        </div>
      </div>

      <div className="aw-filter-panel">
        <div className="aw-filter-row">
          <label className="aw-filter-select-all" title={t('admin.templatesManager.selectAll')}>
            <input
              type="checkbox"
              checked={allOnPageSelected}
              onChange={toggleSelectAll}
              aria-label={t('admin.templatesManager.selectAll')}
            />
            <span className="aw-filter-count">{t('admin.resultCount', { count: query.data?.total ?? 0 })}</span>
          </label>
          <label className="aw-filter-search">
            <Search aria-hidden="true" size={14} />
            <input
              type="search"
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder={t('templates.searchPlaceholder')}
              aria-label={t('templates.searchPlaceholder')}
            />
          </label>
          <div className="aw-filter-select">
            <Select
              aria-label={t('admin.templatesManager.category')}
              value={category}
              onChange={(event) => {
                setCategory(event.target.value)
                setPage(1)
              }}
              options={categoryOptions}
            />
          </div>
          <div className="aw-filter-select">
            <Select
              aria-label={t('admin.templatesManager.readiness')}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as TemplateReadinessStatus | '')
                setPage(1)
              }}
              options={readinessOptions}
            />
          </div>
          <div className="aw-filter-select">
            <Select
              aria-label={t('admin.templatesManager.visibility')}
              value={published}
              onChange={(event) => {
                setPublished(event.target.value as 'true' | 'false' | '')
                setPage(1)
              }}
              options={visibilityOptions}
            />
          </div>
          <div className="aw-filter-select">
            <Select
              aria-label={t('templates.filters.sort')}
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as AdminTemplateSortOption)
                setPage(1)
              }}
              options={sortOptions}
            />
          </div>
          <div className="aw-filter-select">
            <Select
              aria-label={t('admin.templatesManager.perPage', { count: pageSize })}
              value={String(pageSize)}
              onChange={(event) => {
                setPageSize(Number(event.target.value))
                setPage(1)
              }}
              options={pageSizeOptions}
            />
          </div>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="aw-bulk-bar text-sm">
          <div className="flex items-center gap-2 font-bold text-[#f4d9a4]">
            <CheckSquare size={17} />
            <span>{t('admin.templatesManager.selectedCount', { count: selectedIds.length })}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="gold"
              size="sm"
              loading={bulkBusy}
              leadingIcon={<Eye size={15} />}
              onClick={() => { void handleBulkPublish(true) }}
            >
              {t('admin.templatesManager.publishSelected')}
            </Button>
            <Button
              type="button"
              variant="light"
              size="sm"
              loading={bulkBusy}
              leadingIcon={<EyeOff size={15} />}
              onClick={() => { void handleBulkPublish(false) }}
            >
              {t('admin.templatesManager.hideSelected')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-[#e4d6ed] hover:bg-[#41274f]"
              disabled={bulkBusy}
              onClick={() => setSelectedIds([])}
            >
              {t('admin.templatesManager.clearSelection')}
            </Button>
          </div>
        </div>
      )}

      {query.isError ? (
        <div className="cw-panel border-[#b95670]/45 bg-[#f7dfe5]/90 text-sm text-[#7d233d]" role="alert">
          <p className="font-bold">{t('admin.templatesManager.loadError')}</p>
          <p className="mt-1 text-xs">{resolveErrorText(query.error)}</p>
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => { void query.refetch() }}>
            {t('admin.templatesManager.retry')}
          </Button>
        </div>
      ) : query.isPending ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-card bg-[#e6d8ed]/70" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="cw-panel">
          <EmptyState
            title={t('admin.templatesManager.noTemplatesTitle')}
            description={t('admin.templatesManager.noTemplatesDescription')}
            action={
              <Button type="button" variant="gold" onClick={openCreateModal}>
                {t('admin.addTemplate')}
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="aw-table-card hidden md:flex">
            <div className="aw-table-scroll">
              <table className="w-full min-w-[860px] text-start text-sm">
                <thead className="aw-table-head text-xs font-bold">
                  <tr>
                    <th className="w-11 px-3.5 py-2.5 text-start">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={toggleSelectAll}
                        aria-label={t('admin.templatesManager.selectAll')}
                      />
                    </th>
                    <th className="px-3.5 py-2.5 text-start">{t('admin.template')}</th>
                    <th className="px-3.5 py-2.5 text-start">{t('admin.templatesManager.category')}</th>
                    <th className="px-3.5 py-2.5 text-start">{t('admin.price')}</th>
                    <th className="px-3.5 py-2.5 text-start">{t('admin.templatesManager.readiness')}</th>
                    <th className="px-3.5 py-2.5 text-start">{t('admin.templatesManager.visibility')}</th>
                    <th className="px-3.5 py-2.5 text-start">{t('admin.templatesManager.preview')}</th>
                    <th className="px-3.5 py-2.5 text-start">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#241230]/10">
                  {items.map((template) => {
                    const checked = selectedIds.includes(template.id)
                    const rowBusy = busyId === template.id
                    const title = isArabic ? template.nameAr : template.nameEn
                    const secondaryTitle = isArabic ? template.nameEn : template.nameAr
                    const categoryLabel = isArabic ? template.categoryNameAr : template.categoryNameEn
                    const previewImage = template.previewImage
                    return (
                      <tr
                        key={template.id}
                        className={`transition-colors ${checked ? 'bg-[#fceac7]/35' : 'hover:bg-[#d8c6e3]/65'}`}
                      >
                        <td className="px-3.5 py-2.5 align-middle">
                          <input
                            type="checkbox"
                            className="size-4 accent-[#241230]"
                            checked={checked}
                            onChange={() => toggleSelectOne(template.id)}
                            aria-label={t('admin.templatesManager.selectRow', { name: title })}
                          />
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          <div className="flex items-center gap-3">
                            {previewImage ? (
                              <button
                                type="button"
                                onClick={() => setZoomedImage({ src: previewImage, title, subtitle: secondaryTitle })}
                                aria-label={title}
                                className="flex h-12 w-10 shrink-0 cursor-zoom-in items-center justify-center overflow-hidden rounded-lg border border-[#b9985e]/40 bg-[#241230] p-0 transition hover:scale-105 hover:border-[#b9985e]"
                              >
                                <img
                                  className="h-full w-full object-cover"
                                  src={previewImage}
                                  alt={title}
                                  loading="lazy"
                                  decoding="async"
                                />
                              </button>
                            ) : (
                              <div className="flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#b9985e]/40 bg-[#241230] text-[#f4d9a4]">
                                <Link2 size={16} />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-bold text-[#241230]">{title}</p>
                                <span className="rounded-full border border-[#241230]/15 bg-[#d8c6e3] px-2 py-0.5 text-[0.65rem] font-semibold text-[#594362]">
                                  {mediaModeLabel(template)}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-[#594362]">{secondaryTitle}</p>
                              <p className="mt-0.5 text-[0.7rem] text-[#594362]/85" dir="ltr">
                                {template.slug} · {formatUpdatedDate(template.updatedAt)}
                              </p>
                              {template.linkedInvitationsCount > 0 && (
                                <p className="mt-1 text-[0.7rem] font-bold text-[#8f6a35]">
                                  {t('admin.templatesManager.linkedWarning', { count: template.linkedInvitationsCount })}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          <Badge tone="plum">{categoryLabel}</Badge>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle font-semibold text-[#241230]">
                          {template.price !== null ? formatMoney(template.price, i18n.language) : t('templates.customPrice')}
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          <Badge tone={template.status === 'ready' ? 'success' : 'gold'}>
                            {template.status === 'ready' ? t('admin.templatesManager.ready') : t('admin.templatesManager.comingSoon')}
                          </Badge>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          <button
                            type="button"
                            disabled={rowBusy}
                            onClick={() => {
                              void handleQuickPatch(
                                template,
                                { isPublished: !template.isPublished },
                                t('admin.templatesManager.visibilityUpdated'),
                              )
                            }}
                            className={`inline-flex min-h-8 items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-bold transition ${
                              template.isPublished
                                ? 'border-[#73985f]/50 bg-[#e6efdf] text-[#2e4a24] hover:bg-[#d8e8cd]'
                                : 'border-[#241230]/20 bg-[#d8c6e3] text-[#594362] hover:bg-[#c4b0d1]'
                            }`}
                          >
                            {template.isPublished ? <Eye size={13} /> : <EyeOff size={13} />}
                            <span>{template.isPublished ? t('admin.templatesManager.published') : t('admin.templatesManager.hidden')}</span>
                          </button>
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          {template.demoUrl ? (
                            <a
                              href={template.demoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="aw-preview-link inline-flex min-h-8 items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-bold"
                            >
                              <ExternalLink size={13} />
                              <span>{t('admin.templatesManager.openPreview')}</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openEditModal(template, true)}
                              className="inline-flex min-h-8 items-center gap-1.5 rounded-pill border border-[#8f6a35]/45 bg-[#fceac7]/70 px-2.5 py-1 text-xs font-bold text-[#241230] transition hover:bg-[#f4d9a4]"
                            >
                              <Link2 size={13} />
                              <span>{t('admin.templatesManager.addDemoLink')}</span>
                            </button>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 align-middle">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => {
                                void handleQuickPatch(
                                  template,
                                  { isFeatured: !template.isFeatured },
                                  t('admin.templatesManager.featuredUpdated'),
                                )
                              }}
                              aria-label={t('admin.toggleFeatured')}
                              className={`grid size-8 place-items-center rounded-full border transition ${
                                template.isFeatured
                                  ? 'border-[#b9985e] bg-[#fceac7] text-[#8f6a35]'
                                  : 'border-[#241230]/15 bg-[#d8c6e3] text-[#594362] hover:border-[#b9985e]'
                              }`}
                            >
                              <Star size={14} fill={template.isFeatured ? 'currentColor' : 'none'} />
                            </button>
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => openEditModal(template, false)}
                              aria-label={t('admin.edit')}
                              className="grid size-8 place-items-center rounded-full border border-[#241230]/15 bg-[#d8c6e3] text-[#241230] transition hover:border-[#241230]"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => { void handleDelete(template) }}
                              aria-label={t('admin.delete')}
                              className="grid size-8 place-items-center rounded-full border border-[#b95670]/35 bg-[#f7dfe5]/75 text-[#8f2d49] transition hover:bg-[#f7dfe5]"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {(query.data?.totalPages ?? 1) > 1 && (
              <div className="aw-table-footer">
                <AdminPagination
                  page={query.data?.page ?? page}
                  totalPages={query.data?.totalPages ?? 1}
                  onPageChange={(nextPage) => setPage(nextPage)}
                />
              </div>
            )}
          </div>

          <div className="grid gap-3 md:hidden">
            {items.map((template) => {
              const checked = selectedIds.includes(template.id)
              const rowBusy = busyId === template.id
              const title = isArabic ? template.nameAr : template.nameEn
              const secondaryTitle = isArabic ? template.nameEn : template.nameAr
              const categoryLabel = isArabic ? template.categoryNameAr : template.categoryNameEn
              const previewImage = template.previewImage
              return (
                <article
                  key={template.id}
                  className={`aw-template-card transition ${checked ? 'is-selected' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 size-5 shrink-0 accent-[#241230]"
                      checked={checked}
                      onChange={() => toggleSelectOne(template.id)}
                      aria-label={t('admin.templatesManager.selectRow', { name: title })}
                    />
                    {previewImage ? (
                      <button
                        type="button"
                        onClick={() => setZoomedImage({ src: previewImage, title, subtitle: secondaryTitle })}
                        aria-label={title}
                        className="flex h-20 w-16 shrink-0 cursor-zoom-in items-center justify-center overflow-hidden rounded-xl border border-[#b9985e]/45 bg-[#241230] p-0 transition hover:scale-105 hover:border-[#b9985e]"
                      >
                        <img className="h-full w-full object-cover" src={previewImage} alt={title} loading="lazy" decoding="async" />
                      </button>
                    ) : (
                      <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#b9985e]/45 bg-[#241230] text-[#f4d9a4]">
                        <ImageIcon size={20} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-bold leading-snug text-[#241230]">{title}</h3>
                        <button
                          type="button"
                          disabled={rowBusy}
                          onClick={() => {
                            void handleQuickPatch(
                              template,
                              { isFeatured: !template.isFeatured },
                              t('admin.templatesManager.featuredUpdated'),
                            )
                          }}
                          aria-label={t('admin.toggleFeatured')}
                          className="grid size-9 shrink-0 place-items-center rounded-full border border-[#b9985e]/45 bg-[#d8c6e3] text-[#8f6a35]"
                        >
                          <Star size={16} fill={template.isFeatured ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-[#594362]" dir="ltr">{template.slug}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge tone="plum">{categoryLabel}</Badge>
                        <Badge tone={template.status === 'ready' ? 'success' : 'gold'}>
                          {template.status === 'ready' ? t('admin.templatesManager.ready') : t('admin.templatesManager.comingSoon')}
                        </Badge>
                        <span className="rounded-pill border border-[#241230]/15 bg-[#d8c6e3] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#594362]">
                          {mediaModeLabel(template)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#241230]/10 pt-3 text-xs">
                    <span className="font-bold text-[#241230]">
                      {template.price !== null ? formatMoney(template.price, i18n.language) : t('templates.customPrice')}
                    </span>
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => {
                        void handleQuickPatch(
                          template,
                          { isPublished: !template.isPublished },
                          t('admin.templatesManager.visibilityUpdated'),
                        )
                      }}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-pill border px-3.5 py-1.5 text-xs font-bold ${
                        template.isPublished
                          ? 'border-[#73985f]/50 bg-[#e6efdf] text-[#2e4a24]'
                          : 'border-[#241230]/20 bg-[#d8c6e3] text-[#594362]'
                      }`}
                    >
                      {template.isPublished ? <Eye size={14} /> : <EyeOff size={14} />}
                      <span>{template.isPublished ? t('admin.templatesManager.published') : t('admin.templatesManager.hidden')}</span>
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {template.demoUrl ? (
                      <a
                        href={template.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="aw-preview-link inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-pill px-3 text-xs font-bold"
                      >
                        <ExternalLink size={14} />
                        <span>{t('admin.templatesManager.openPreview')}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEditModal(template, true)}
                        className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-pill border border-[#8f6a35]/45 bg-[#fceac7]/80 px-3 text-xs font-bold text-[#241230]"
                      >
                        <Link2 size={14} />
                        <span>{t('admin.templatesManager.addDemoLink')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => openEditModal(template, false)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-pill border border-[#241230]/20 bg-[#d8c6e3] px-4 text-xs font-bold text-[#241230]"
                    >
                      <Pencil size={14} />
                      <span>{t('admin.edit')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => { void handleDelete(template) }}
                      aria-label={t('admin.delete')}
                      className="grid size-11 shrink-0 place-items-center rounded-full border border-[#b95670]/35 bg-[#f7dfe5] text-[#8f2d49]"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>

          <div className="md:hidden">
            <AdminPagination
              page={query.data?.page ?? page}
              totalPages={query.data?.totalPages ?? 1}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </div>
        </>
      )}

      {toast && (
        <div className="fixed bottom-5 end-5 z-40">
          <Toast tone={toast.tone} title={toast.message} onClose={() => setToast(null)} />
        </div>
      )}

      {editorOpen && (
        <TemplateEditorModal
          key={`${editing?.id ?? 'new'}-${String(focusDemoLink)}`}
          open={editorOpen}
          editing={editing}
          focusDemoLink={focusDemoLink}
          categories={categories}
          saving={saving}
          errorMessage={editorError}
          onClose={() => {
            if (saving) return
            setEditorOpen(false)
            setEditing(null)
            setEditorError(null)
          }}
          onSubmitCreate={handleCreate}
          onSubmitUpdate={handleUpdate}
        />
      )}

      <TemplateBulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(result) => {
          void refreshList()
          setToast({
            tone: result.failed > 0 ? 'warning' : 'success',
            message: `${t('admin.templatesManager.importAdded')}: ${result.imported} · ${t('admin.templatesManager.importSkipped')}: ${result.skipped}`,
          })
        }}
      />

      <Modal
        open={Boolean(zoomedImage)}
        onClose={() => setZoomedImage(null)}
        title={zoomedImage?.title ?? ''}
        className="max-w-2xl"
      >
        {zoomedImage && (
          <div className="flex flex-col items-center gap-3">
            <div className="flex w-full items-center justify-center overflow-hidden rounded-2xl border border-[#b9985e]/45 bg-[#241230] p-2">
              <img
                src={zoomedImage.src}
                alt={zoomedImage.title}
                className="max-h-[72dvh] w-auto max-w-full rounded-xl object-contain"
              />
            </div>
            {zoomedImage.subtitle && (
              <p className="text-xs font-semibold text-muted">{zoomedImage.subtitle}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
