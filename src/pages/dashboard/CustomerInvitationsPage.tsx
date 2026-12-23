import { Link } from 'react-router'
import { EventCover, InvitationActions, PageHeading, StatusBadge, WorkspaceState } from '@/components/customer/workspace-ui'
import { useCustomerWorkspace, useDashboardTranslation } from '@/features/customer/use-customer-workspace'

export default function CustomerInvitationsPage() {
  const { result, selectInvitation } = useCustomerWorkspace()
  const { t, language, date } = useDashboardTranslation()
  if (!result?.invitations.length) return <WorkspaceState />
  return <div><PageHeading title={t('invitations')} description={t('invitationHint')} actions={<Link className="cw-button cw-button--gold" to="/create-invitation">{t('newInvitation')}</Link>} /><div className="cw-invitation-list">{result.invitations.map((invitation) => <article className="cw-panel" key={invitation.id}><div className="cw-invitation-summary"><EventCover invitation={invitation} /><div><StatusBadge status={invitation.status} /><h2>{invitation.event.title[language]}</h2><p>{date(invitation.event.date)}</p><Link className="cw-text-link" to={`/dashboard/invitations/${invitation.id}`} onClick={() => selectInvitation(invitation.id)}>{t('seeEvent')}</Link></div></div><InvitationActions invitation={invitation} /></article>)}</div></div>
}
