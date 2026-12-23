import { useEffect } from 'react'
import { useBlocker } from 'react-router'
import { useDashboardTranslation } from '@/features/customer/use-customer-workspace'
import { CustomerSheet } from './workspace-ui'

export function UnsavedChanges({ dirty }: { dirty: boolean }) {
  const { t } = useDashboardTranslation()
  const blocker = useBlocker(dirty)
  useEffect(() => { if (!dirty) return; const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }; window.addEventListener('beforeunload', handler); return () => window.removeEventListener('beforeunload', handler) }, [dirty])
  return <CustomerSheet open={blocker.state === 'blocked'} onClose={() => blocker.state === 'blocked' && blocker.reset()} title={t('p2.unsaved')}><p className="cw-note">{t('p2.discardHint')}</p><div className="cw-actions"><button className="cw-button cw-button--outline" type="button" onClick={() => blocker.state === 'blocked' && blocker.reset()}>{t('p2.keepEditing')}</button><button className="cw-button cw-button--gold" type="button" onClick={() => blocker.state === 'blocked' && blocker.proceed()}>{t('p2.discard')}</button></div></CustomerSheet>
}
