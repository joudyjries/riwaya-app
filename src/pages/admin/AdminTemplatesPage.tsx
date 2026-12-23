import { SITE_CURRENCY, formatMoney, getCurrencyName } from '@/config/currency'
import { useMemo, useState } from 'react'
import { Archive, Copy, Eye, Pencil, Star, Trash2 } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { templateCategories, templateColors, templateFeatures, templateStyles } from '@/features/templates/data'
import { useAdminStore } from '@/stores/admin.store'
import { getAdminTemplates, toInvitationTemplate } from '@/services/admin.service'
import type { AdminTemplateFormValues } from '@/types/admin'
import type { InvitationTemplate } from '@/types/template'
import { AdminDemoBadge, AdminPageHeader, AdminPagination, AdminSelectFilter, AdminStatusBadge, AdminTable, AdminTableCell, AdminToolbar } from '@/components/admin/admin-components'
import { getLocalizedValue } from '@/lib/localized'
import { Button, Input, Modal, Select, Textarea, Toast } from '@/components/ui'

const emptyForm: AdminTemplateFormValues = { nameAr: '', nameEn: '', descriptionAr: '', descriptionEn: '', slug: '', status: 'draft', price: '', currency: SITE_CURRENCY, deliveryValue: '1', deliveryUnit: 'days', isFeatured: false, isPublished: false, categoryIds: ['wedding'], styles: ['classic'], colors: [templateColors[0]], coverImage: '/templates/noor-01.svg', gallery: ['/templates/noor-01.svg'], demoUrl: '', features: ['rsvp'], supportedLanguages: ['ar', 'en'] }

export default function AdminTemplatesPage() {
  const { t, i18n } = useTranslation()
  const languageName = (value: { ar: string; en: string }) => getLocalizedValue(value, i18n.language)
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<InvitationTemplate | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<AdminTemplateFormValues>(emptyForm)
  const [toast, setToast] = useState<string | null>(null)
  const upsertTemplate = useAdminStore((state) => state.upsertTemplate)
  const removeTemplate = useAdminStore((state) => state.removeTemplate)
  const archiveTemplate = useAdminStore((state) => state.archiveTemplate)
  const duplicateTemplate = useAdminStore((state) => state.duplicateTemplate)
  const toggleFeatured = useAdminStore((state) => state.toggleTemplateFeatured)
  const { data } = useQuery({ queryKey: ['admin-templates', search, status, page], queryFn: () => getAdminTemplates({ search, status, page }) })
  const items = data?.items ?? []

  const openNew = () => { setEditing(null); setForm({ ...emptyForm, categoryIds: [...emptyForm.categoryIds], styles: [...emptyForm.styles], colors: [...emptyForm.colors], gallery: [...emptyForm.gallery], features: [...emptyForm.features], supportedLanguages: [...emptyForm.supportedLanguages] }); setModalOpen(true) }
  const openEdit = (template: InvitationTemplate) => {
    setEditing(template)
    setModalOpen(true)
    setForm({ id: template.id, nameAr: template.name.ar, nameEn: template.name.en, descriptionAr: template.description.ar, descriptionEn: template.description.en, slug: template.slug, status: template.status, price: template.price?.toString() ?? '', currency: SITE_CURRENCY, deliveryValue: template.deliveryTime?.value.toString() ?? '', deliveryUnit: template.deliveryTime?.unit ?? 'days', isFeatured: template.isFeatured, isPublished: template.isPublished, categoryIds: [...template.categoryIds], styles: [...template.styles], colors: [...template.colors], coverImage: template.coverImage, gallery: [...template.gallery], demoUrl: template.demoUrl ?? '', features: [...template.features], supportedLanguages: [...template.supportedLanguages] })
  }
  const update = <K extends keyof AdminTemplateFormValues>(key: K, value: AdminTemplateFormValues[K]) => setForm((current) => ({ ...current, [key]: value }))
  const save = () => {
    if (!form.nameAr.trim() || !form.nameEn.trim() || !form.slug.trim()) return
    upsertTemplate(toInvitationTemplate(form, editing ?? undefined))
    setEditing(null)
    setModalOpen(false)
    void queryClient.invalidateQueries({ queryKey: ['admin-templates'] })
    setToast(t('admin.saved'))
  }
  const handleDelete = (template: InvitationTemplate) => { if (window.confirm(t('admin.confirmDelete'))) { removeTemplate(template.id); void queryClient.invalidateQueries({ queryKey: ['admin-templates'] }); setToast(t('admin.deleted')) } }
  const handleArchive = (template: InvitationTemplate) => { if (window.confirm(t('admin.confirmArchive'))) { archiveTemplate(template.id); void queryClient.invalidateQueries({ queryKey: ['admin-templates'] }); setToast(t('admin.archived')) } }
  const handleDuplicate = (template: InvitationTemplate) => { duplicateTemplate(template.id); void queryClient.invalidateQueries({ queryKey: ['admin-templates'] }); setToast(t('admin.duplicated')) }
  const handleToggleFeatured = (template: InvitationTemplate) => { toggleFeatured(template.id); void queryClient.invalidateQueries({ queryKey: ['admin-templates'] }) }
  const statusOptions = useMemo(() => ['ready', 'on_demand', 'coming_soon', 'draft'].map((value) => ({ value, label: t(`templates.status.${value === 'on_demand' ? 'onDemand' : value === 'coming_soon' ? 'comingSoon' : value}`) })), [t])

  return (
    <div>
      <AdminPageHeader titleKey="admin.templates" descriptionKey="admin.templatesDescription" actions={<AdminDemoBadge />} />
      <AdminToolbar search={search} onSearch={(value) => { setSearch(value); setPage(1) }} searchPlaceholder={t('templates.searchPlaceholder')} onAdd={openNew} addLabel={t('admin.addTemplate')}>
        <AdminSelectFilter label={t('admin.allStatuses')} value={status} onChange={(value) => { setStatus(value); setPage(1) }} options={statusOptions} />
      </AdminToolbar>
      <div className="mb-4 flex items-center justify-between text-xs text-brand-primary/55"><span>{t('admin.resultCount', { count: data?.total ?? 0 })}</span><span>{t('admin.nineProgrammed')}</span></div>
      <AdminTable headers={[t('admin.template'), t('admin.status'), t('admin.price'), t('admin.featured'), t('admin.updated'), t('admin.actions')]}>
        {items.map((template) => <tr key={template.id}><AdminTableCell><div className="flex items-center gap-3"><img className="size-12 rounded-md object-cover" src={template.coverImage} alt="" /><div><p className="font-bold">{languageName(template.name)}</p><p className="mt-1 text-xs text-brand-primary/45">{template.slug}</p></div></div></AdminTableCell><AdminTableCell><AdminStatusBadge status={template.status} /></AdminTableCell><AdminTableCell>{template.price !== undefined ? formatMoney(template.price, i18n.language) : t('templates.customPrice')}</AdminTableCell><AdminTableCell><button type="button" className="text-brand-gold" onClick={() => handleToggleFeatured(template)} aria-label={t('admin.toggleFeatured')}><Star fill={template.isFeatured ? 'currentColor' : 'none'} size={17} /></button></AdminTableCell><AdminTableCell muted>{template.updatedAt}</AdminTableCell><AdminTableCell><div className="flex items-center gap-1"><Link className="icon-button size-8" to={`/templates/${template.slug}`} aria-label={t('admin.view')}><Eye size={15} /></Link><button className="icon-button size-8" type="button" onClick={() => openEdit(template)} aria-label={t('admin.edit')}><Pencil size={15} /></button><button className="icon-button size-8" type="button" onClick={() => handleDuplicate(template)} aria-label={t('admin.duplicate')}><Copy size={15} /></button><button className="icon-button size-8" type="button" onClick={() => handleArchive(template)} aria-label={t('admin.archive')}><Archive size={15} /></button><button className="icon-button size-8 text-red-700" type="button" onClick={() => handleDelete(template)} aria-label={t('admin.delete')}><Trash2 size={15} /></button></div></AdminTableCell></tr>)}
      </AdminTable>
      <AdminPagination page={data?.page ?? page} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />
      {toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}
      <Modal open={modalOpen} onClose={() => { setEditing(null); setModalOpen(false) }} title={editing ? t('admin.editTemplate') : t('admin.addTemplate')} className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t('admin.nameArabic')} value={form.nameAr} onChange={(event) => update('nameAr', event.target.value)} />
          <Input label={t('admin.nameEnglish')} value={form.nameEn} onChange={(event) => update('nameEn', event.target.value)} />
          <Textarea label={t('admin.descriptionArabic')} value={form.descriptionAr} onChange={(event) => update('descriptionAr', event.target.value)} />
          <Textarea label={t('admin.descriptionEnglish')} value={form.descriptionEn} onChange={(event) => update('descriptionEn', event.target.value)} />
          <Input label={t('admin.slug')} value={form.slug} onChange={(event) => update('slug', event.target.value)} />
          <Select label={t('admin.status')} value={form.status} onChange={(event) => update('status', event.target.value as AdminTemplateFormValues['status'])} options={statusOptions} />
          <Input label={t('admin.price')} type="number" step="0.01" value={form.price} onChange={(event) => update('price', event.target.value)} />
          <Input label={t('admin.currency')} value={getCurrencyName(i18n.language)} readOnly />
          <Input label={t('admin.coverImage')} value={form.coverImage} onChange={(event) => update('coverImage', event.target.value)} />
          <Input label={t('admin.demoUrl')} value={form.demoUrl} onChange={(event) => update('demoUrl', event.target.value)} placeholder="/invite/slug" />
        </div>
        <fieldset className="mt-5"><legend className="mb-2 text-sm font-bold text-brand-dark">{t('admin.categories')}</legend><div className="flex flex-wrap gap-2">{templateCategories.map((item) => <label className="inline-flex items-center gap-2 rounded-pill border border-line px-3 py-2 text-xs" key={item.id}><input type="checkbox" checked={form.categoryIds.includes(item.id)} onChange={(event) => update('categoryIds', event.target.checked ? [...form.categoryIds, item.id] : form.categoryIds.filter((id) => id !== item.id))} />{t(item.labelKey)}</label>)}</div></fieldset>
        <fieldset className="mt-5"><legend className="mb-2 text-sm font-bold text-brand-dark">{t('admin.styles')}</legend><div className="flex flex-wrap gap-2">{templateStyles.map((item) => <label className="inline-flex items-center gap-2 rounded-pill border border-line px-3 py-2 text-xs" key={item.id}><input type="checkbox" checked={form.styles.includes(item.id)} onChange={(event) => update('styles', event.target.checked ? [...form.styles, item.id] : form.styles.filter((id) => id !== item.id))} />{t(item.labelKey)}</label>)}</div></fieldset>
        <fieldset className="mt-5"><legend className="mb-2 text-sm font-bold text-brand-dark">{t('admin.features')}</legend><div className="flex flex-wrap gap-2">{templateFeatures.map((item) => <label className="inline-flex items-center gap-2 rounded-pill border border-line px-3 py-2 text-xs" key={item.id}><input type="checkbox" checked={form.features.includes(item.id)} onChange={(event) => update('features', event.target.checked ? [...form.features, item.id] : form.features.filter((id) => id !== item.id))} />{t(item.labelKey)}</label>)}</div></fieldset>
        <div className="mt-5 flex flex-wrap gap-4 text-sm"><label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(event) => update('isFeatured', event.target.checked)} />{t('admin.featured')}</label><label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isPublished} onChange={(event) => update('isPublished', event.target.checked)} />{t('admin.published')}</label></div>
        <div className="mt-6 flex justify-end gap-2"><Button variant="ghost" onClick={() => { setEditing(null); setModalOpen(false) }}>{t('common.close')}</Button><Button variant="gold" onClick={save}>{t('admin.save')}</Button></div>
      </Modal>
      <Button className="sr-only" onClick={openNew}>{t('admin.add')}</Button>
    </div>
  )
}
