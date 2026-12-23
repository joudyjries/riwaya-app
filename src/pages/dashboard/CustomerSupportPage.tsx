import { MessageCircle } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { PageHeading } from '@/components/customer/workspace-ui'
import { useCustomerWorkspace, useDashboardTranslation } from '@/features/customer/use-customer-workspace'
import { useCustomerDashboardStore } from '@/stores/customer-dashboard.store'
export default function CustomerSupportPage() {
  const { customerId } = useCustomerWorkspace()
  const { t, relative } = useDashboardTranslation()
  const requests = useCustomerDashboardStore((state) => state.supportRequests)
  const own = requests.filter((request) => request.customerId === customerId)
  return <div><PageHeading title={t('help')} description={t('helpHint')} /><section className="cw-panel"><MessageCircle size={26} strokeWidth={1.2} /><p className="cw-note" style={{ marginBlock: 20 }}>{t('requestNote')}</p><a className="cw-button cw-button--gold" href={siteConfig.whatsappUrl} target="_blank" rel="noopener noreferrer">{t('whatsapp')}</a></section><section className="cw-panel" style={{ marginTop: 20 }}><h2>{t('sessionRequests')}</h2>{own.length ? <dl className="cw-detail-list">{own.map((request) => <div key={request.id}><dt>{relative(request.createdAt)}</dt><dd><strong>{request.subject}</strong><p>{request.message}</p></dd></div>)}</dl> : <p className="cw-note" style={{ marginTop: 15 }}>{t('noRequests')}</p>}</section></div>
}
