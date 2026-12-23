import { useState, type FormEvent } from 'react'
import { useCustomerWorkspace, useDashboardTranslation } from '@/features/customer/use-customer-workspace'
import { useCustomerDashboardStore } from '@/stores/customer-dashboard.store'
import { useLocaleStore } from '@/stores/locale.store'
import type { CustomerProfile } from '@/types/customer'
import { UnsavedChanges } from '@/components/customer/UnsavedChanges'
import { PageHeading, WorkspaceState } from '@/components/customer/workspace-ui'

export default function CustomerProfilePage() {
  const { result, notify } = useCustomerWorkspace()
  const { t, language } = useDashboardTranslation()
  if (!result) return <WorkspaceState />
  return <div><PageHeading title={t('account')} description={t('profileHint')} /><ProfileForm key={result.customer.customerId} initial={result.customer} onSave={(profile) => { useCustomerDashboardStore.getState().updateProfile(profile); useLocaleStore.getState().setLanguage(profile.language); notify(t('saved')) }} language={language} /></div>
}
function ProfileForm({ initial, onSave, language }: { initial: CustomerProfile; onSave: (profile: CustomerProfile) => void; language: 'ar' | 'en' }) {
  const { t } = useDashboardTranslation()
  const [form, setForm] = useState(initial); const [saved, setSaved] = useState(initial)
  const save = (event: FormEvent) => { event.preventDefault(); onSave(form); setSaved(form) }
  return <form className="cw-profile-layout" onSubmit={save}><UnsavedChanges dirty={JSON.stringify(form) !== JSON.stringify(saved)} /><section className="cw-panel"><div className="cw-account-person"><span className="cw-avatar cw-avatar--large">{form.name[language].slice(0, 1)}</span><div><strong>{t('personalInfo')}</strong><span>{form.email}</span></div></div><div className="cw-form"><label>{t('nameAr')}<input value={form.name.ar} required maxLength={140} dir="rtl" onChange={(event) => setForm({ ...form, name: { ...form.name, ar: event.target.value } })} /></label><label>{t('nameEn')}<input value={form.name.en} required maxLength={140} dir="ltr" onChange={(event) => setForm({ ...form, name: { ...form.name, en: event.target.value } })} /></label><label>{t('email')}<input value={form.email} required type="email" dir="ltr" onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>{t('phone')}<input value={form.phone} required type="tel" dir="ltr" minLength={7} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label>{t('language')}<select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value as 'ar' | 'en' })}><option value="ar">العربية</option><option value="en">English</option></select></label><button className="cw-button cw-button--gold" type="submit">{t('save')}</button></div></section><section className="cw-panel"><h2>{t('preferences')}</h2><p className="cw-note">{t('preferencesHint')}</p><div className="cw-preferences">{(['orderUpdates', 'rsvpUpdates', 'paymentUpdates', 'hostingReminders'] as const).map((key) => <label key={key}><span>{t(`preference.${key}`)}</span><input type="checkbox" role="switch" checked={form.notifications[key]} onChange={(event) => setForm({ ...form, notifications: { ...form.notifications, [key]: event.target.checked } })} /></label>)}</div><p className="cw-note">{t('profileNote')}</p></section></form>
}
