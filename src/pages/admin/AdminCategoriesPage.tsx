import { useMemo, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useAdminStore } from '@/stores/admin.store'
import type { AdminCategoryRecord } from '@/types/admin'
import { AdminDemoBadge, AdminPageHeader, AdminSelectFilter, AdminStatusBadge, AdminTable, AdminTableCell, AdminToolbar } from '@/components/admin/admin-components'
import { getLocalizedValue } from '@/lib/localized'
import { Button, Input, Modal, Select, Toast } from '@/components/ui'

const emptyCategory: AdminCategoryRecord = { id: '', type: 'occasion', name: { ar: '', en: '' }, slug: '', order: 1, isVisible: true, templateCount: 0 }

export default function AdminCategoriesPage() {
  const { t, i18n } = useTranslation()
  const localized = (value: { ar: string; en: string }) => getLocalizedValue(value, i18n.language)
  const categories = useAdminStore((state) => state.categories)
  const upsertCategory = useAdminStore((state) => state.upsertCategory)
  const removeCategory = useAdminStore((state) => state.removeCategory)
  const [type, setType] = useState('')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<AdminCategoryRecord | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(emptyCategory)
  const [toast, setToast] = useState<string | null>(null)
  const items = useMemo(() => categories.filter((item) => (!type || item.type === type) && `${item.name.ar} ${item.name.en} ${item.slug}`.toLowerCase().includes(search.toLowerCase())), [categories, search, type])
  const openNew = () => { setEditing(null); setForm({ ...emptyCategory, id: `category-${Date.now()}` }); setModalOpen(true) }
  const openEdit = (item: AdminCategoryRecord) => { setEditing(item); setForm(item); setModalOpen(true) }
  const save = () => { if (!form.name.ar.trim() || !form.name.en.trim()) return; upsertCategory({ ...form, slug: form.slug || form.name.en.toLowerCase().replaceAll(' ', '-') }); setEditing(null); setModalOpen(false); setToast(t('admin.saved')) }
  const confirmDelete = (item: AdminCategoryRecord) => { if (window.confirm(t('admin.confirmDelete'))) { removeCategory(item.id); setToast(t('admin.deleted')) } }
  return <div><AdminPageHeader titleKey="admin.categories" descriptionKey="admin.categoriesDescription" actions={<AdminDemoBadge />} /><AdminToolbar search={search} onSearch={setSearch} onAdd={openNew} addLabel={t('admin.addCategory')}><AdminSelectFilter label={t('admin.categoryType')} value={type} onChange={setType} options={['occasion', 'style', 'color', 'subcategory'].map((value) => ({ value, label: t(`admin.categoryTypes.${value}`) }))} /></AdminToolbar><AdminTable headers={[t('admin.name'), t('admin.categoryType'), t('admin.order'), t('admin.templatesCount'), t('admin.visibility'), t('admin.actions')]}>{items.map((item) => <tr key={item.id}><AdminTableCell><div className="flex items-center gap-2">{item.color && <span className="size-4 rounded-full border border-line" style={{ backgroundColor: item.color }} />}{localized(item.name)}</div><span className="mt-1 block text-xs text-brand-primary/45">{item.slug}</span></AdminTableCell><AdminTableCell><AdminStatusBadge status={item.type} /></AdminTableCell><AdminTableCell>{item.order}</AdminTableCell><AdminTableCell>{item.templateCount}</AdminTableCell><AdminTableCell><AdminStatusBadge status={item.isVisible ? 'active' : 'archived'} /></AdminTableCell><AdminTableCell><div className="flex gap-1"><button className="icon-button size-8" type="button" onClick={() => openEdit(item)} aria-label={t('admin.edit')}><Pencil size={15} /></button><button className="icon-button size-8 text-red-700" type="button" onClick={() => confirmDelete(item)} aria-label={t('admin.delete')}><Trash2 size={15} /></button></div></AdminTableCell></tr>)}</AdminTable>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<Modal open={modalOpen} onClose={() => { setEditing(null); setModalOpen(false) }} title={editing ? t('admin.editCategory') : t('admin.addCategory')}><div className="space-y-4"><Input label={t('admin.nameArabic')} value={form.name.ar} onChange={(event) => setForm((current) => ({ ...current, name: { ...current.name, ar: event.target.value } }))} /><Input label={t('admin.nameEnglish')} value={form.name.en} onChange={(event) => setForm((current) => ({ ...current, name: { ...current.name, en: event.target.value } }))} /><Input label={t('admin.slug')} value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} /><Select label={t('admin.categoryType')} value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as AdminCategoryRecord['type'] }))} options={['occasion', 'style', 'color', 'subcategory'].map((value) => ({ value, label: t(`admin.categoryTypes.${value}`) }))} /><Input label={t('admin.order')} type="number" value={form.order} onChange={(event) => setForm((current) => ({ ...current, order: Number(event.target.value) }))} /><label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isVisible} onChange={(event) => setForm((current) => ({ ...current, isVisible: event.target.checked }))} />{t('admin.visible')}</label><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => { setEditing(null); setModalOpen(false) }}>{t('common.close')}</Button><Button variant="gold" onClick={save}>{t('admin.save')}</Button></div></div></Modal></div>
}
