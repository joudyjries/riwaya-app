import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAdminStore } from '@/stores/admin.store'
import { templateCatalog } from '@/features/templates/data'
import type { AdminContentSettings } from '@/types/admin'
import { AdminDemoBadge, AdminPageHeader } from '@/components/admin/admin-components'
import { getLocalizedValue } from '@/lib/localized'
import { Button, Card, CardContent, Input, Select, Textarea, Toast } from '@/components/ui'

export default function AdminContentPage() {
  const { t, i18n } = useTranslation()
  const language = (value: { ar: string; en: string }) => getLocalizedValue(value, i18n.language)
  const initial = useAdminStore((state) => state.contentSettings)
  const updateSettings = useAdminStore((state) => state.updateContentSettings)
  const [form, setForm] = useState<AdminContentSettings>(initial)
  const [toast, setToast] = useState<string | null>(null)
  const save = () => { updateSettings(form); setToast(t('admin.saved')) }
  return <div><AdminPageHeader titleKey="admin.content" descriptionKey="admin.contentDescription" actions={<AdminDemoBadge />} /><div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]"><Card><CardContent><h2 className="font-display text-2xl text-brand-dark">{t('admin.homepageContent')}</h2><p className="mt-2 text-sm leading-6 text-brand-primary/60">{t('admin.sharedContentNote')}</p><div className="mt-6 space-y-4"><Input label={t('admin.taglineArabic')} value={form.tagline.ar} onChange={(event) => setForm((current) => ({ ...current, tagline: { ...current.tagline, ar: event.target.value } }))} /><Input label={t('admin.taglineEnglish')} value={form.tagline.en} onChange={(event) => setForm((current) => ({ ...current, tagline: { ...current.tagline, en: event.target.value } }))} /><Input label={t('admin.contactEmail')} value={form.contactEmail} onChange={(event) => setForm((current) => ({ ...current, contactEmail: event.target.value }))} /><Input label={t('admin.whatsapp')} value={form.whatsapp} onChange={(event) => setForm((current) => ({ ...current, whatsapp: event.target.value }))} /><Input label={t('admin.instagram')} value={form.instagram} onChange={(event) => setForm((current) => ({ ...current, instagram: event.target.value }))} /><Textarea label={t('admin.faqNote')} value={form.faqNote.en} onChange={(event) => setForm((current) => ({ ...current, faqNote: { ...current.faqNote, en: event.target.value } }))} /><Button variant="gold" onClick={save}>{t('admin.save')}</Button></div></CardContent></Card><Card><CardContent><h2 className="font-display text-2xl text-brand-dark">{t('admin.featuredTemplates')}</h2><p className="mt-2 text-sm leading-6 text-brand-primary/60">{t('admin.featuredTemplatesNote')}</p><div className="mt-5 space-y-2">{templateCatalog.filter((item) => item.isPublished && item.status !== 'draft').map((item) => <label className="flex items-center gap-3 rounded-md border border-line p-3 text-sm" key={item.id}><input type="checkbox" checked={form.featuredTemplateIds.includes(item.id)} onChange={(event) => setForm((current) => ({ ...current, featuredTemplateIds: event.target.checked ? [...current.featuredTemplateIds, item.id] : current.featuredTemplateIds.filter((id) => id !== item.id) }))} /><span className="flex-1">{language(item.name)}</span><span className="text-xs text-brand-primary/45">{item.slug}</span></label>)}</div></CardContent></Card></div>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<div className="mt-5 rounded-card border border-dashed border-brand-champagne p-4 text-sm text-brand-primary/60"><Select label={t('admin.contentLocale')} options={[{ value: 'ar', label: t('common.arabic') }, { value: 'en', label: t('common.english') }]} defaultValue="ar" /><p className="mt-3">{t('admin.contentFutureNote')}</p></div></div>
}
