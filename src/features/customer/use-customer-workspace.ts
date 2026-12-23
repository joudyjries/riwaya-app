import { useContext, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CustomerWorkspaceContext } from './workspace-context'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { dashboardDate, dashboardNumber, dashboardRelative, dashboardTime, westernDigits } from './dashboard-format'

export function useCustomerWorkspace() {
  const context = useContext(CustomerWorkspaceContext)
  if (!context) throw new Error('CustomerWorkspaceContext is missing')
  return context
}
export function useOccasionClock() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const update = () => setNow(Date.now()); const timer = window.setInterval(update, 60000); window.addEventListener('focus', update); return () => { window.clearInterval(timer); window.removeEventListener('focus', update) } }, [])
  return now
}
export function useDashboardTranslation() {
  const translation = useTranslation('customerDashboard')
  const language: 'ar' | 'en' = translation.i18n.language === 'en' ? 'en' : 'ar'
  // This also covers literal digits and i18next's localized count interpolation.
  const translate = translation.t
  const t = useMemo(() => ((...args: Parameters<typeof translate>) => westernDigits(translate(...args))) as typeof translate, [translate])
  return {
    ...translation, t, language,
    number: dashboardNumber,
    date: (value: string, options?: Intl.DateTimeFormatOptions) => dashboardDate(value, language, options),
    time: (value: string) => dashboardTime(value, language),
    relative: (value: string) => dashboardRelative(value, language),
  }
}

export function useCustomerAction() {
  const { notify } = useCustomerWorkspace()
  const { t } = useDashboardTranslation()
  return async <T,>(action: () => T | Promise<T>, success = 'p2.saved'): Promise<{ ok: true; data: T } | { ok: false }> => {
    try { const data = await action(); const persistent = useInvitationDataStore.getState().persistence === 'persistent'; const savesData = ['p2.saved', 'saved', 'p2.restored', 'p2.removed', 'requestSaved', 'p2.requestLocal', 'p2.markedRead'].includes(success); notify(t(!savesData || persistent ? success : 'p2.savedMemory')); return { ok: true, data } }
    catch (error) { const key = error instanceof Error && error.name === 'ZodError' ? 'p2.validation' : error instanceof Error ? `p2.${error.message}` : 'p2.saveError'; notify(t(key, { defaultValue: t('p2.saveError') })); return { ok: false } }
  }
}
