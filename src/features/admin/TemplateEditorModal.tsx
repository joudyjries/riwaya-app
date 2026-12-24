import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ExternalLink, ImagePlus, Link2, Trash2, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { SITE_CURRENCY, getCurrencyName } from '@/config/currency'
import { Button, Input, Modal, Select, Textarea } from '@/components/ui'
import { adminTemplatesApi } from '@/services/admin-templates.service'
import { slugifyTemplateName } from '@/features/admin/template-import-parser'
import { ApiClientError } from '@/services/api/client'
import type {
  AdminTemplateCreateInput,
  AdminTemplatePatchInput,
  AdminTemplateRecord,
  TemplateCategoryItem,
  TemplateReadinessStatus,
} from '../../../packages/shared/src/templates'

interface TemplateEditorModalProps {
  open: boolean
  editing: AdminTemplateRecord | null
  focusDemoLink: boolean
  categories: TemplateCategoryItem[]
  saving: boolean
  errorMessage: string | null
  onClose: () => void
  onSubmitCreate: (input: AdminTemplateCreateInput) => Promise<void>
  onSubmitUpdate: (id: string, patch: AdminTemplatePatchInput) => Promise<void>
}

interface EditorFormState {
  nameAr: string
  nameEn: string
  slug: string
  categoryId: string
  descriptionAr: string
  descriptionEn: string
  previewImage: string
  demoUrl: string
  price: string
  currency: string
  status: TemplateReadinessStatus
  isPublished: boolean
  isFeatured: boolean
  sortOrder: string
}

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maxImageBytes = 5 * 1024 * 1024

function buildInitialState(editing: AdminTemplateRecord | null, categories: TemplateCategoryItem[]): EditorFormState {
  if (editing) {
    return {
      nameAr: editing.nameAr,
      nameEn: editing.nameEn,
      slug: editing.slug,
      categoryId: editing.categoryId,
      descriptionAr: editing.descriptionAr,
      descriptionEn: editing.descriptionEn,
      previewImage: editing.previewImage ?? '',
      demoUrl: editing.demoUrl ?? '',
      price: editing.price === null ? '' : String(editing.price),
      currency: editing.currency || SITE_CURRENCY,
      status: editing.status,
      isPublished: editing.isPublished,
      isFeatured: editing.isFeatured,
      sortOrder: String(editing.sortOrder),
    }
  }
  return {
    nameAr: '',
    nameEn: '',
    slug: '',
    categoryId: categories[0]?.id ?? 'wedding',
    descriptionAr: '',
    descriptionEn: '',
    previewImage: '',
    demoUrl: '',
    price: '',
    currency: SITE_CURRENCY,
    status: 'coming_soon',
    isPublished: false,
    isFeatured: false,
    sortOrder: '0',
  }
}

export function TemplateEditorModal({
  open,
  editing,
  focusDemoLink,
  categories,
  saving,
  errorMessage,
  onClose,
  onSubmitCreate,
  onSubmitUpdate,
}: TemplateEditorModalProps) {
  const { t, i18n } = useTranslation()
  const { t: tAuth } = useTranslation('accountAuth')
  const [form, setForm] = useState<EditorFormState>(() => buildInitialState(editing, categories))
  const [localError, setLocalError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const demoInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open || !focusDemoLink) return
    const timer = window.setTimeout(() => demoInputRef.current?.focus(), 80)
    return () => window.clearTimeout(timer)
  }, [open, focusDemoLink])

  const updateField = <K extends keyof EditorFormState>(key: K, value: EditorFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setLocalError(null)
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!allowedImageTypes.has(file.type.toLowerCase())) {
      setLocalError(tAuth('errors.INVALID_IMAGE_FILE'))
      return
    }
    if (file.size > maxImageBytes) {
      setLocalError(tAuth('errors.IMAGE_TOO_LARGE'))
      return
    }

    setUploading(true)
    setLocalError(null)
    setUploadSuccess(null)
    try {
      const uploaded = await adminTemplatesApi.uploadImage(file)
      setForm((current) => ({ ...current, previewImage: uploaded.url }))
      setUploadSuccess(t('admin.templatesManager.imageUploaded'))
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

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const nameAr = form.nameAr.trim()
    const nameEn = form.nameEn.trim()
    const slug = form.slug.trim().toLowerCase()
    const previewImage = form.previewImage.trim()
    const demoUrl = form.demoUrl.trim()

    if (!nameAr || !nameEn || !slug || !form.categoryId) {
      setLocalError(t('admin.templatesManager.validationRequiredNames'))
      return
    }
    if (/^data:/i.test(previewImage)) {
      setLocalError(t('admin.templatesManager.validationNoBase64'))
      return
    }
    if (!previewImage && !demoUrl) {
      setLocalError(t('admin.templatesManager.validationMediaOrDemo'))
      return
    }

    const parsedPrice = form.price.trim() === '' ? null : Number(form.price)
    const parsedSortOrder = form.sortOrder.trim() === '' ? 0 : Math.max(0, Math.trunc(Number(form.sortOrder) || 0))

    const payload: AdminTemplateCreateInput = {
      nameAr,
      nameEn,
      slug,
      categoryId: form.categoryId,
      descriptionAr: form.descriptionAr.trim(),
      descriptionEn: form.descriptionEn.trim(),
      previewImage: previewImage || null,
      demoUrl: demoUrl || null,
      price: parsedPrice !== null && Number.isFinite(parsedPrice) ? parsedPrice : null,
      currency: form.currency || SITE_CURRENCY,
      status: form.status,
      isPublished: form.isPublished,
      isFeatured: form.isFeatured,
      sortOrder: parsedSortOrder,
    }

    if (editing) {
      await onSubmitUpdate(editing.id, payload)
    } else {
      await onSubmitCreate(payload)
    }
  }

  const categoryOptions = categories.map((category) => ({
    value: category.id,
    label: i18n.language.startsWith('ar') ? category.nameAr : category.nameEn,
  }))

  const readinessOptions = [
    { value: 'ready', label: t('admin.templatesManager.ready') },
    { value: 'coming_soon', label: t('admin.templatesManager.comingSoon') },
  ]

  const displayedError = localError ?? errorMessage

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? t('admin.editTemplate') : t('admin.addTemplate')}
      className="max-h-[92vh] max-w-3xl overflow-y-auto border-[#f4d9a4]/50 bg-[#d8c6e3]"
    >
      <form className="space-y-5" onSubmit={(event) => { void handleSubmit(event) }}>
        <div className="rounded-card border border-[#241230]/15 bg-[#e6d8ed] p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#b9985e]/45 bg-[#241230] text-[#f4d9a4]">
              {form.previewImage ? (
                <img className="h-full w-full object-cover" src={form.previewImage} alt={form.nameAr || form.nameEn || ''} />
              ) : (
                <div className="flex flex-col items-center gap-1 px-2 text-center text-[0.7rem]">
                  {form.demoUrl ? <Link2 size={20} /> : <ImagePlus size={20} />}
                  <span>{form.demoUrl ? t('admin.templatesManager.modeLinkOnly') : t('admin.templatesManager.preview')}</span>
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2.5">
              <p className="text-xs leading-5 text-[#594362]">{t('admin.templatesManager.imageHint')}</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(event) => { void handleFileChange(event) }}
                />
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={uploading}
                  leadingIcon={<Upload size={15} />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading
                    ? t('admin.templatesManager.uploadingImage')
                    : form.previewImage
                      ? t('admin.templatesManager.replaceImage')
                      : t('admin.templatesManager.uploadImage')}
                </Button>
                {form.previewImage && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leadingIcon={<Trash2 size={14} />}
                    onClick={() => {
                      updateField('previewImage', '')
                      setUploadSuccess(null)
                    }}
                  >
                    {t('admin.templatesManager.removeImage')}
                  </Button>
                )}
              </div>
              {uploadSuccess && <p className="text-xs font-bold text-[#2e4a24]">{uploadSuccess}</p>}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('admin.nameArabic')}
            value={form.nameAr}
            onChange={(event) => updateField('nameAr', event.target.value)}
            required
          />
          <Input
            label={t('admin.nameEnglish')}
            value={form.nameEn}
            dir="ltr"
            onChange={(event) => updateField('nameEn', event.target.value)}
            required
          />
          <div className="space-y-1.5">
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  label={t('admin.slug')}
                  value={form.slug}
                  dir="ltr"
                  onChange={(event) => updateField('slug', event.target.value.toLowerCase())}
                  placeholder="royal-wedding-gold"
                  required
                />
              </div>
              {!editing && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mb-0.5 shrink-0"
                  onClick={() => {
                    const generated = slugifyTemplateName(form.nameEn || form.nameAr)
                    if (generated) updateField('slug', generated)
                  }}
                >
                  {t('admin.templatesManager.generateSlug')}
                </Button>
              )}
            </div>
          </div>
          <Select
            label={t('admin.templatesManager.category')}
            value={form.categoryId}
            onChange={(event) => updateField('categoryId', event.target.value)}
            options={categoryOptions}
          />
          <Textarea
            label={t('admin.descriptionArabic')}
            value={form.descriptionAr}
            onChange={(event) => updateField('descriptionAr', event.target.value)}
            className="min-h-24"
          />
          <Textarea
            label={t('admin.descriptionEnglish')}
            value={form.descriptionEn}
            dir="ltr"
            onChange={(event) => updateField('descriptionEn', event.target.value)}
            className="min-h-24"
          />
          <Input
            label={t('admin.templatesManager.previewImagePath')}
            value={form.previewImage}
            dir="ltr"
            placeholder="/images/gallery/v2/design-14-720.webp"
            onChange={(event) => updateField('previewImage', event.target.value)}
          />
          <div className="space-y-1">
            <Input
              ref={demoInputRef}
              label={t('admin.templatesManager.demoUrlLabel')}
              hint={t('admin.templatesManager.demoUrlHint')}
              value={form.demoUrl}
              dir="ltr"
              placeholder="/invite/noor-wedding"
              onChange={(event) => updateField('demoUrl', event.target.value)}
            />
            {form.demoUrl.trim() && (
              <a
                href={form.demoUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#241230] underline decoration-[#b9985e]"
              >
                <ExternalLink size={13} />
                {t('admin.templatesManager.openPreview')}
              </a>
            )}
          </div>
          <Select
            label={t('admin.templatesManager.readiness')}
            value={form.status}
            onChange={(event) => updateField('status', event.target.value as TemplateReadinessStatus)}
            options={readinessOptions}
          />
          <Input
            label={t('admin.templatesManager.sortOrderLabel')}
            type="number"
            min="0"
            value={form.sortOrder}
            onChange={(event) => updateField('sortOrder', event.target.value)}
          />
          <Input
            label={t('admin.templatesManager.priceOptional')}
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(event) => updateField('price', event.target.value)}
            placeholder={t('templates.customPrice')}
          />
          <Input
            label={t('admin.currency')}
            value={`${form.currency} — ${getCurrencyName(i18n.language)}`}
            readOnly
          />
        </div>

        <p className="rounded-xl border border-[#b9985e]/40 bg-[#fceac7]/50 px-4 py-2.5 text-xs font-medium text-[#241230]">
          {t('admin.templatesManager.mediaRuleHint')}
        </p>

        <div className="flex flex-wrap gap-5 rounded-xl border border-[#241230]/12 bg-[#e6d8ed] px-4 py-3 text-sm font-semibold text-[#241230]">
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              className="size-4 accent-[#241230]"
              checked={form.isPublished}
              onChange={(event) => updateField('isPublished', event.target.checked)}
            />
            <span>{t('admin.templatesManager.visibility')}: {form.isPublished ? t('admin.templatesManager.published') : t('admin.templatesManager.hidden')}</span>
          </label>
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              className="size-4 accent-[#241230]"
              checked={form.isFeatured}
              onChange={(event) => updateField('isFeatured', event.target.checked)}
            />
            <span>{t('admin.featured')}</span>
          </label>
        </div>

        {displayedError && (
          <p className="rounded-xl border border-[#b95670]/45 bg-[#f7dfe5] px-4 py-3 text-xs font-semibold text-[#7d233d]" role="alert">
            {displayedError}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 border-t border-[#241230]/12 pt-4">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving || uploading}>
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
