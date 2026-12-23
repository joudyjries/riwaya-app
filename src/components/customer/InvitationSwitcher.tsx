import { Check } from 'lucide-react'
import type { CustomerEvent } from '@/features/customer/dashboard-types'
import { useDashboardTranslation } from '@/features/customer/use-customer-workspace'
import { EventCover, StatusBadge } from './workspace-ui'

export function InvitationSwitcher({ invitations, selectedId, onSelect }: { invitations: CustomerEvent[]; selectedId?: string; onSelect: (id: string) => void }) {
  const { t, date, language } = useDashboardTranslation()
  return <div className="cw-invitation-switcher"><p className="cw-note">{t('invitationHint')}</p>{invitations.map((invitation) => <button key={invitation.id} type="button" aria-pressed={selectedId === invitation.id} onClick={() => onSelect(invitation.id)}><EventCover invitation={invitation} /><span className="cw-switcher-copy"><strong>{invitation.event.title[language]}</strong><span>{date(invitation.event.date)}</span><StatusBadge status={invitation.status} /></span><span className="cw-selection-check">{selectedId === invitation.id && <Check size={17} />}</span></button>)}</div>
}
