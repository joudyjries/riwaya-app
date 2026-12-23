import { getCurrencyName } from '@/config/currency'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAdminStore } from '@/stores/admin.store'
import type { AdminSettings } from '@/types/admin'
import { AdminDemoBadge, AdminPageHeader } from '@/components/admin/admin-components'
import { Button, Card, CardContent, Input, Toast } from '@/components/ui'

export default function AdminSettingsPage() {
  const { t, i18n } = useTranslation()
  const initial = useAdminStore((state) => state.settings)
  const updateSettings = useAdminStore((state) => state.updateSettings)
  const [form, setForm] = useState<AdminSettings>(initial)
  const [toast, setToast] = useState<string | null>(null)
  const save = () => { updateSettings(form); setToast(t('admin.saved')) }
  return <div><AdminPageHeader titleKey="admin.settings" descriptionKey="admin.settingsDescription" actions={<AdminDemoBadge />} /><div className="grid gap-5 xl:grid-cols-2"><Card><CardContent><h2 className="font-display text-2xl text-brand-dark">{t('admin.projectIdentity')}</h2><div className="mt-5 space-y-4"><Input label={t('admin.projectName')} value={form.projectName} onChange={(event) => setForm((current) => ({ ...current, projectName: event.target.value }))} /><Input label={t('admin.projectNameAr')} value={form.projectNameAr} onChange={(event) => setForm((current) => ({ ...current, projectNameAr: event.target.value }))} /><Input label={t('admin.defaultCurrency')} value={getCurrencyName(i18n.language)} readOnly /><Input label={t('admin.hostingMonths')} type="number" value={form.defaultHostingMonths} onChange={(event) => setForm((current) => ({ ...current, defaultHostingMonths: Number(event.target.value) }))} /></div></CardContent></Card><Card><CardContent><h2 className="font-display text-2xl text-brand-dark">{t('admin.notificationsAndAccess')}</h2><div className="mt-5 space-y-4"><div><p className="mb-2 text-sm font-bold text-brand-dark">{t('admin.notificationChannels')}</p><div className="flex flex-wrap gap-3">{(['email', 'whatsapp', 'telegram'] as const).map((channel) => <label className="inline-flex items-center gap-2 rounded-pill border border-line px-3 py-2 text-sm" key={channel}><input type="checkbox" checked={form.notificationChannels.includes(channel)} onChange={(event) => setForm((current) => ({ ...current, notificationChannels: event.target.checked ? [...current.notificationChannels, channel] : current.notificationChannels.filter((item) => item !== channel) }))} />{t(`admin.channels.${channel}`)}</label>)}</div></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.telegramConfigured} onChange={(event) => setForm((current) => ({ ...current, telegramConfigured: event.target.checked }))} />{t('admin.telegramFuture')}</label><div className="rounded-md bg-ivory p-4 text-sm leading-6 text-brand-primary/60">{t('admin.authFutureNote')}</div><Button variant="gold" onClick={save}>{t('admin.save')}</Button></div></CardContent></Card></div><Card className="mt-5"><CardContent><h2 className="font-display text-2xl text-brand-dark">{t('admin.activityLog')}</h2><p className="mt-2 text-sm leading-6 text-brand-primary/60">{t('admin.activityLogNote')}</p></CardContent></Card>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}</div>
}
