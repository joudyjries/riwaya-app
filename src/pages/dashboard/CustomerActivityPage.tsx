import { ActivityFeed } from '@/components/customer/dashboard-cards'
import { PageHeading, WorkspaceState } from '@/components/customer/workspace-ui'
import { useCustomerWorkspace, useDashboardTranslation } from '@/features/customer/use-customer-workspace'
export default function CustomerActivityPage() {
  const { result } = useCustomerWorkspace()
  const { t } = useDashboardTranslation()
  if (!result?.data) return <WorkspaceState />
  return <div><PageHeading title={t('activityPage')} description={t('activityHint')} /><section className="cw-panel"><ActivityFeed activities={result.data.activity} /></section></div>
}
