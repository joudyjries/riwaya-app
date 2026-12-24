import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  Eye,
  EyeOff,
  LayoutGrid,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tags,
  Trash2,
  Upload,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { SeoMeta } from '@/components/shared'
import { Badge, Button, EmptyState, Input, Modal, Select, Skeleton, Toast } from '@/components/ui'
import { authKey } from '@/features/auth/auth-hooks'
import { slugifyTemplateName } from '@/features/admin/template-import-parser'
import { occasionArt } from '@/features/marketing/occasion-art'
import { adminCategoriesApi } from '@/services/categories.service'
import { adminTemplatesApi } from '@/services/admin-templates.service'
import { ApiClientError } from '@/services/api/client'
import type {
  AdminCategoryCreateInput,
  AdminCategoryPatchInput,
  AdminCategoryRecord,
  AdminCategorySortOption,
} from '../../../packages/shared/src/categories'

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maxImageBytes = 5 * 1024 * 1024

interface CategoryFormState {
  nameAr: string
  nameEn: string
  slug: string
  descriptionAr: string
  descriptionEn: string
  coverImage: string
  sortOrder: string
  isVisible: boolean
}

function buildInitialCategoryForm(editing: AdminCategoryRecord | null, nextSortOrder: number): CategoryFormState {
  if (editing) {
    return {
      nameAr: editing.nameAr,
      nameEn: editing.nameEn,
      slug: editing.slug,
      descriptionAr: editing.descriptionAr,
      descriptionEn: editing.descriptionEn,
      coverImage: editing.coverImage ?? '',
      sortOrder: String(editing.sortOrder),
      isVisible: editing.isVisible,
    }
  }
  return {
    nameAr: '',
    nameEn: '',
    slug: '',
    descriptionAr: '',
    descriptionEn: '',
    coverImage: '',
    sortOrder: String(nextSortOrder),
    isVisible: true,
  }
}

interface CategoryEditorModalProps {
  editing: AdminCategoryRecord | null
  nextSortOrder: number
  saving: boolean
  errorMessage: string | null
  onClose: () => void
  onSubmitCreate: (input: AdminCategoryCreateInput) => Promise<void>
  onSubmitUpdate: (id: string, patch: AdminCategoryPatchInput) => Promise<void>
}

function CategoryEditorModal({
  editing,
  nextSortOrder,
  saving,
  errorMessage,
  onClose,
  onSubmitCreate,
  onSubmitUpdate,
}: CategoryEditorModalProps) {
  const { t } = useTranslation()
  const { t: tAuth } = useTranslation('accountAuth')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState<CategoryFormState>(() => buildInitialCategoryForm(editing, nextSortOrder))
  const [localError, setLocalError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const defaultArt = occasionArt[form.slug.trim()] ?? occasionArt[editing?.slug ?? ''] ?? occasionArt.special
  const previewSrc = form.coverImage.trim() || defaultArt.small

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setLocalError(null)
    if (!allowedImageTypes.has(file.type.toLowerCase())) {
      setLocalError(tAuth('errors.INVALID_IMAGE_FILE'))
      return
    }
    if (file.size > maxImageBytes) {
      setLocalError(tAuth('errors.IMAGE_TOO_LARGE'))
      return
    }
    setUploading(true)
    try {
      const uploaded = await adminTemplatesApi.uploadImage(file)
      setForm((current) => ({ ...current, coverImage: uploaded.url }))
    } catch (failure) {
      if (failure instanceof ApiClientError) {
        setLocalError(tAuth(`errors.${failure.code}`, { defaultValue: failure.message }))
      } else {
        setLocalError(tAuth('network'))
      }
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(null)
    const nameAr = form.nameAr.trim()
    const nameEn = form.nameEn.trim()
    const slug = (form.slug.trim() || slugifyTemplateName(nameEn || nameAr)).toLowerCase()
    const coverImage = form.coverImage.trim() || null
    const sortOrder = Math.max(0, Number.parseInt(form.sortOrder, 10) || 0)

    if (!nameAr || !nameEn || !slug) {
      setLocalError(t('admin.templatesManager.validationRequiredNames'))
      return
    }
    if (coverImage && /^data:/i.test(coverImage)) {
      setLocalError(t('admin.templatesManager.validationNoBase64'))
      return
    }

    if (editing) {
      void onSubmitUpdate(editing.id, {
        nameAr,
        nameEn,
        slug,
        descriptionAr: form.descriptionAr.trim(),
        descriptionEn: form.descriptionEn.trim(),
        coverImage,
        sortOrder,
        isVisible: form.isVisible,
      })
      return
    }

    void onSubmitCreate({
      slug,
      nameAr,
      nameEn,
      descriptionAr: form.descriptionAr.trim(),
      descriptionEn: form.descriptionEn.trim(),
      coverImage,
      sortOrder,
      isVisible: form.isVisible,
    })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? t('admin.editCategory') : t('admin.addCategory')}
      className="max-w-xl"
    >
      <form className="max-h-[78dvh] space-y-4 overflow-y-auto pe-1" onSubmit={handleSubmit}>
        {(localError || errorMessage) && (
          <p className="rounded-xl border border-[#b95670]/45 bg-[#f7dfe5] px-3.5 py-2.5 text-xs font-bold text-[#7d233d]" role="alert">
            {localError ?? errorMessage}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label={t('admin.nameArabic')}
            required
            value={form.nameAr}
            onChange={(event) => setForm((current) => ({ ...current, nameAr: event.target.value }))}
          />
          <Input
            label={t('admin.nameEnglish')}
            required
            dir="ltr"
            value={form.nameEn}
            onChange={(event) => setForm((current) => ({ ...current, nameEn: event.target.value }))}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <Input
            label={t('admin.slug')}
            required
            dir="ltr"
            value={form.slug}
            onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))}
          />
          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setForm((current) => ({ ...current, slug: slugifyTemplateName(current.nameEn || current.nameAr) }))}
            >
              {t('admin.templatesManager.generateSlug')}
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label={t('admin.categoriesManager.taglineAr')}
            value={form.descriptionAr}
            onChange={(event) => setForm((current) => ({ ...current, descriptionAr: event.target.value }))}
          />
          <Input
            label={t('admin.categoriesManager.taglineEn')}
            dir="ltr"
            value={form.descriptionEn}
            onChange={(event) => setForm((current) => ({ ...current, descriptionEn: event.target.value }))}
          />
        </div>

        <div className="rounded-xl border border-[#241230]/15 bg-[#e6d8ed]/75 p-3.5">
          <div className="flex items-center gap-3.5">
            <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-[#b9985e]/45 bg-[#241230]">
              <img src={previewSrc} alt={form.nameAr || form.nameEn} className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-xs text-[#594362]">{t('admin.categoriesManager.coverHint')}</p>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(event) => { void handleUpload(event) }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={uploading}
                  leadingIcon={<Upload size={14} />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? t('admin.templatesManager.uploadingImage') : t('admin.templatesManager.uploadImage')}
                </Button>
                {form.coverImage && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setForm((current) => ({ ...current, coverImage: '' }))}
                  >
                    {t('admin.templatesManager.removeImage')}
                  </Button>
                )}
              </div>
            </div>
          </div>
          <div className="mt-3">
            <Input
              label={t('admin.coverImage')}
              dir="ltr"
              placeholder="/api/v1/media/templates/..."
              value={form.coverImage}
              onChange={(event) => setForm((current) => ({ ...current, coverImage: event.target.value }))}
            />
          </div>
        </div>

        <div className="grid items-center gap-3 sm:grid-cols-2">
          <Input
            label={t('admin.templatesManager.sortOrderLabel')}
            type="number"
            min="0"
            dir="ltr"
            value={form.sortOrder}
            onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))}
          />
          <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm font-bold text-[#241230]">
            <input
              type="checkbox"
              className="size-4 accent-[#241230]"
              checked={form.isVisible}
              onChange={(event) => setForm((current) => ({ ...current, isVisible: event.target.checked }))}
            />
            <span>{t('admin.visible')}</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" disabled={saving || uploading} onClick={onClose}>
            {t('common.close')}
          </Button>
          <Button type="submit" variant="gold" loading={saving} disabled={uploading}>
            {t('admin.save')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default function AdminCategoriesPage() {
  const { t, i18n } = useTranslation()
  const { t: tAuth } = useTranslation('accountAuth')
  const queryClient = useQueryClient()
  const isArabic = i18n.language.startsWith('ar')

  const [search, setSearch] = useState('')
  const [visible, setVisible] = useState<'true' | 'false' | ''>('')
  const [sort, setSort] = useState<AdminCategorySortOption>('sort_order')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<AdminCategoryRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [editorError, setEditorError] = useState<string | null>(null)
  const [zoomedImage, setZoomedImage] = useState<{ src: string; title: string; subtitle: string } | null>(null)
  const [toast, setToast] = useState<{ tone: 'success' | 'warning'; message: string } | null>(null)

  const query = useQuery({
    queryKey: ['admin-categories', search, visible, sort],
    queryFn: ({ signal }) => adminCategoriesApi.list({ search, visible, sort }, signal),
    retry: false,
  })

  const items = useMemo(() => query.data?.items ?? [], [query.data])
  const summary = query.data?.summary ?? { total: 0, visible: 0, hidden: 0, withTemplates: 0 }

  const resolveErrorText = (failure: unknown) => {
    if (failure instanceof ApiClientError) {
      if (failure.status === 401) void queryClient.invalidateQueries({ queryKey: authKey })
      return tAuth(`errors.${failure.code}`, { defaultValue: failure.message })
    }
    return tAuth('network')
  }

  const refreshAll = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] }),
      queryClient.invalidateQueries({ queryKey: ['public-categories'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-templates'] }),
      queryClient.invalidateQueries({ queryKey: ['public-templates'] }),
    ])

  const openCreateModal = () => {
    setEditing(null)
    setEditorError(null)
    setEditorOpen(true)
  }

  const openEditModal = (category: AdminCategoryRecord) => {
    setEditing(category)
    setEditorError(null)
    setEditorOpen(true)
  }

  const handleCreate = async (input: AdminCategoryCreateInput) => {
    setSaving(true)
    setEditorError(null)
    try {
      await adminCategoriesApi.create(input)
      await refreshAll()
      setEditorOpen(false)
      setEditing(null)
      setToast({ tone: 'success', message: t('admin.categoriesManager.createdReal') })
    } catch (failure) {
      setEditorError(resolveErrorText(failure))
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (id: string, patch: AdminCategoryPatchInput) => {
    setSaving(true)
    setEditorError(null)
    try {
      await adminCategoriesApi.update(id, patch)
      await refreshAll()
      setEditorOpen(false)
      setEditing(null)
      setToast({ tone: 'success', message: t('admin.categoriesManager.savedReal') })
    } catch (failure) {
      setEditorError(resolveErrorText(failure))
    } finally {
      setSaving(false)
    }
  }

  const handleToggleVisible = async (category: AdminCategoryRecord) => {
    setBusyId(category.id)
    try {
      await adminCategoriesApi.update(category.id, { isVisible: !category.isVisible })
      await refreshAll()
      setToast({ tone: 'success', message: t('admin.categoriesManager.visibilityUpdated') })
    } catch (failure) {
      setToast({ tone: 'warning', message: resolveErrorText(failure) })
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (category: AdminCategoryRecord) => {
    const label = isArabic ? category.nameAr : category.nameEn
    if (!window.confirm(t('admin.categoriesManager.confirmDelete', { name: label }))) return
    setBusyId(category.id)
    try {
      await adminCategoriesApi.remove(category.id)
      await refreshAll()
      setToast({ tone: 'success', message: t('admin.categoriesManager.deletedReal') })
    } catch (failure) {
      setToast({ tone: 'warning', message: resolveErrorText(failure) })
    } finally {
      setBusyId(null)
    }
  }

  const visibilityOptions = useMemo(
    () => [
      { value: '', label: t('admin.categoriesManager.allVisibility') },
      { value: 'true', label: t('admin.categoriesManager.visibleOnly') },
      { value: 'false', label: t('admin.categoriesManager.hiddenOnly') },
    ],
    [t],
  )

  const sortOptions = useMemo(
    () => [
      { value: 'sort_order', label: t('admin.categoriesManager.sortOrder') },
      { value: 'name', label: t('admin.categoriesManager.sortName') },
      { value: 'templates_desc', label: t('admin.categoriesManager.sortTemplates') },
    ],
    [t],
  )

  const resolveThumb = (category: AdminCategoryRecord) => {
    if (category.coverImage) return { card: category.coverImage, full: category.coverImage }
    const art = occasionArt[category.slug] ?? occasionArt[category.id] ?? occasionArt.special
    return { card: art.small, full: art.large }
  }

  return (
    <div className="aw-templates-page">
      <SeoMeta title={t('admin.categories')} description={t('admin.categoriesDescription')} />

      <div className="aw-top-strip">
        <div className="aw-top-title">
          <h1>{t('admin.categories')}</h1>
        </div>

        <div className="aw-kpi-strip">
          <div className="aw-kpi-chip aw-kpi-chip--featured">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><Tags size={11} /></span>
              <span>{t('admin.categoriesManager.totalCategories')}</span>
            </span>
            <strong className="cw-number">{summary.total}</strong>
          </div>
          <div className="aw-kpi-chip" data-tone="success">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><Eye size={11} /></span>
              <span>{t('admin.categoriesManager.visibleCount')}</span>
            </span>
            <strong className="cw-number">{summary.visible}</strong>
          </div>
          <div className="aw-kpi-chip">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><EyeOff size={11} /></span>
              <span>{t('admin.categoriesManager.hiddenCount')}</span>
            </span>
            <strong className="cw-number">{summary.hidden}</strong>
          </div>
          <div className="aw-kpi-chip">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><LayoutGrid size={11} /></span>
              <span>{t('admin.categoriesManager.withTemplates')}</span>
            </span>
            <strong className="cw-number">{summary.withTemplates}</strong>
          </div>
        </div>

        <div className="aw-top-actions">
          <button
            type="button"
            className="cw-button cw-button--outline"
            onClick={() => { void query.refetch() }}
          >
            <RefreshCw size={13} />
            <span>{t('admin.ordersManager.refresh')}</span>
          </button>
          <button
            type="button"
            className="cw-button cw-button--gold"
            onClick={openCreateModal}
          >
            <Plus size={13} />
            <span>{t('admin.addCategory')}</span>
          </button>
        </div>
      </div>

      <div className="aw-filter-panel">
        <div className="aw-filter-row">
          <span className="aw-filter-count px-1.5">{t('admin.resultCount', { count: items.length })}</span>
          <label className="aw-filter-search">
            <Search aria-hidden="true" size={14} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('admin.categoriesManager.searchPlaceholder')}
              aria-label={t('admin.categoriesManager.searchPlaceholder')}
            />
          </label>
          <div className="aw-filter-select">
            <Select
              aria-label={t('admin.visibility')}
              value={visible}
              onChange={(event) => setVisible(event.target.value as 'true' | 'false' | '')}
              options={visibilityOptions}
            />
          </div>
          <div className="aw-filter-select">
            <Select
              aria-label={t('templates.filters.sort')}
              value={sort}
              onChange={(event) => setSort(event.target.value as AdminCategorySortOption)}
              options={sortOptions}
            />
          </div>
        </div>
      </div>

      {query.isError ? (
        <div className="cw-panel border-[#b95670]/45 bg-[#f7dfe5]/90 text-sm text-[#7d233d]" role="alert">
          <p className="font-bold">{t('admin.categoriesManager.loadError')}</p>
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
            title={t('admin.categoriesManager.emptyTitle')}
            description={t('admin.categoriesManager.emptyDescription')}
            action={
              <Button type="button" variant="gold" onClick={openCreateModal}>
                {t('admin.addCategory')}
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="aw-table-card hidden md:flex">
            <div className="aw-table-scroll">
              <table className="w-full min-w-[820px] text-start text-sm">
                <thead className="aw-table-head text-xs font-bold">
                  <tr>
                    <th className="w-[34%] px-4 py-3 text-start">{t('admin.name')}</th>
                    <th className="w-[26%] px-4 py-3 text-start">{t('admin.categoriesManager.taglineAr')}</th>
                    <th className="w-[8%] px-3 py-3 text-start">{t('admin.order')}</th>
                    <th className="w-[12%] px-3 py-3 text-start">{t('admin.templatesCount')}</th>
                    <th className="w-[10%] px-3 py-3 text-start">{t('admin.visibility')}</th>
                    <th className="w-[10%] px-4 py-3 text-start">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#241230]/10">
                  {items.map((category) => {
                    const rowBusy = busyId === category.id
                    const title = isArabic ? category.nameAr : category.nameEn
                    const secondaryTitle = isArabic ? category.nameEn : category.nameAr
                    const tagline = (isArabic ? category.descriptionAr : category.descriptionEn) || '—'
                    const thumb = resolveThumb(category)
                    return (
                      <tr key={category.id} className="transition-colors hover:bg-[#d8c6e3]/65">
                        <td className="px-4 py-2.5 align-middle">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setZoomedImage({ src: thumb.full, title, subtitle: secondaryTitle })}
                              aria-label={title}
                              className="flex h-12 w-10 shrink-0 cursor-zoom-in items-center justify-center overflow-hidden rounded-lg border border-[#b9985e]/40 bg-[#241230] p-0 transition hover:scale-105 hover:border-[#b9985e]"
                            >
                              <img className="h-full w-full object-cover" src={thumb.card} alt={title} loading="lazy" decoding="async" />
                            </button>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-bold text-[#241230]">{title}</p>
                                <span className="rounded-full border border-[#241230]/15 bg-[#d8c6e3] px-2 py-0.5 text-[0.65rem] font-semibold text-[#594362]">
                                  {category.coverImage ? t('admin.categoriesManager.customArtwork') : t('admin.categoriesManager.defaultArtwork')}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-[#594362]">{secondaryTitle}</p>
                              <p className="mt-0.5 text-[0.7rem] text-[#594362]/85">
                                <span className="inline-block" dir="ltr">{category.slug}</span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 align-middle">
                          <p className="text-xs font-medium text-[#241230]">{tagline}</p>
                        </td>
                        <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                          <Badge tone="plum">
                            <span dir="ltr">{String(category.sortOrder).padStart(2, '0')}</span>
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                          <p className="text-xs font-bold text-[#241230]">
                            {t('admin.categoriesManager.linkedTemplates', {
                              published: category.publishedTemplatesCount,
                              total: category.templatesCount,
                            })}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                          <button
                            type="button"
                            disabled={rowBusy}
                            onClick={() => { void handleToggleVisible(category) }}
                            className={`inline-flex min-h-8 items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-bold transition ${
                              category.isVisible
                                ? 'border-[#73985f]/50 bg-[#e6efdf] text-[#2e4a24] hover:bg-[#d8e8cd]'
                                : 'border-[#241230]/20 bg-[#d8c6e3] text-[#594362] hover:bg-[#c4b0d1]'
                            }`}
                          >
                            {category.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                            <span>{category.isVisible ? t('admin.visible') : t('admin.templatesManager.hidden')}</span>
                          </button>
                        </td>
                        <td className="px-4 py-2.5 align-middle whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => openEditModal(category)}
                              title={t('admin.edit')}
                              aria-label={t('admin.edit')}
                              className="grid size-8 place-items-center rounded-full border border-[#241230]/15 bg-[#d8c6e3] text-[#241230] transition hover:border-[#241230]"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => { void handleDelete(category) }}
                              title={t('admin.delete')}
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
          </div>

          <div className="grid gap-3 md:hidden">
            {items.map((category) => {
              const rowBusy = busyId === category.id
              const title = isArabic ? category.nameAr : category.nameEn
              const secondaryTitle = isArabic ? category.nameEn : category.nameAr
              const tagline = (isArabic ? category.descriptionAr : category.descriptionEn) || '—'
              const thumb = resolveThumb(category)
              return (
                <article key={category.id} className="aw-template-card">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => setZoomedImage({ src: thumb.full, title, subtitle: secondaryTitle })}
                      aria-label={title}
                      className="flex h-16 w-14 shrink-0 cursor-zoom-in items-center justify-center overflow-hidden rounded-xl border border-[#b9985e]/45 bg-[#241230] p-0"
                    >
                      <img className="h-full w-full object-cover" src={thumb.card} alt={title} loading="lazy" decoding="async" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-[#241230]">{title}</h3>
                          <p className="text-xs text-[#594362]">{secondaryTitle}</p>
                        </div>
                        <Badge tone="plum">
                          <span dir="ltr">{String(category.sortOrder).padStart(2, '0')}</span>
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[#241230]">{tagline}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#241230]/10 pt-3">
                    <span className="text-xs font-bold text-[#594362]">
                      {t('admin.categoriesManager.linkedTemplates', {
                        published: category.publishedTemplatesCount,
                        total: category.templatesCount,
                      })}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => { void handleToggleVisible(category) }}
                        className={`inline-flex min-h-9 items-center gap-1 rounded-pill border px-3 text-xs font-bold ${
                          category.isVisible
                            ? 'border-[#73985f]/50 bg-[#e6efdf] text-[#2e4a24]'
                            : 'border-[#241230]/20 bg-[#d8c6e3] text-[#594362]'
                        }`}
                      >
                        {category.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                        <span>{category.isVisible ? t('admin.visible') : t('admin.templatesManager.hidden')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => openEditModal(category)}
                        aria-label={t('admin.edit')}
                        className="grid size-9 place-items-center rounded-full border border-[#241230]/20 bg-[#d8c6e3] text-[#241230]"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => { void handleDelete(category) }}
                        aria-label={t('admin.delete')}
                        className="grid size-9 place-items-center rounded-full border border-[#b95670]/35 bg-[#f7dfe5] text-[#8f2d49]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}

      {toast && (
        <div className="fixed bottom-5 end-5 z-40">
          <Toast tone={toast.tone} title={toast.message} onClose={() => setToast(null)} />
        </div>
      )}

      {editorOpen && (
        <CategoryEditorModal
          key={editing?.id ?? 'new'}
          editing={editing}
          nextSortOrder={summary.total + 1}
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

      <Modal
        open={Boolean(zoomedImage)}
        onClose={() => setZoomedImage(null)}
        title={zoomedImage?.title ?? ''}
        className="max-w-xl"
      >
        {zoomedImage && (
          <div className="flex flex-col items-center gap-3">
            <div className="flex w-full items-center justify-center overflow-hidden rounded-2xl border border-[#b9985e]/45 bg-[#241230] p-2">
              <img
                src={zoomedImage.src}
                alt={zoomedImage.title}
                className="max-h-[70dvh] w-auto max-w-full rounded-xl object-contain"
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
