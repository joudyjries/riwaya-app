import type { Customer, GuestRecord } from '@/types/admin'
import type { CustomerGuestbookMessage, CustomerNotification, CustomerProfile } from '@/types/customer'
import type { InvitationEvent, InvitationGuestView, InvitationLifecycleStatus } from '@/types/invitation-engine'
import type { LocalizedText, TemplateCategory } from '@/types/template'
import type { InvitationFeature } from '@/types/invitation'

/** Customer projections reuse the invitation engine's event and lifecycle contract. */
export interface CustomerEvent {
  id: string
  customerId: Customer['id']
  slug?: string
  templateId: string
  category: TemplateCategory
  coverId?: string
  status: InvitationLifecycleStatus
  event: InvitationEvent
  names: { role: 'groom' | 'bride' | 'host' | 'graduate' | 'celebrant' | 'organization'; name: LocalizedText }[]
  hasGuestList: boolean
  expiresAt?: string
  enabledFeatures?: InvitationFeature[]
  allowGuestbook?: boolean
  guestbookRequiresApproval?: boolean
  maxCompanions?: number
  publishedAt?: string
}

export interface Companion { id: string; name: string; confirmed: boolean }
export interface DashboardRsvp {
  id: string
  guestId: GuestRecord['id']
  invitationId: string
  response: GuestRecord['response']
  companions: Companion[]
  at: string
}
export interface DashboardGuest extends Pick<GuestRecord, 'id' | 'invitationId' | 'name' | 'email' | 'phone' | 'message' | 'group' | 'createdAt'> {
  nameEn?: string
  checkedIn: InvitationGuestView['checkedIn']
  personalToken?: string
  updatedAt?: string
  deletedAt?: string | null
  registered?: boolean
  internalNote?: string
  linkType?: 'public' | 'personal' | 'manual'
}
export interface GuestResponse extends DashboardGuest {
  response: GuestRecord['response']
  companions: Companion[]
  respondedAt?: string
  responseCreatedAt?: string
  responseDeletedAt?: string | null
  history?: { id: string; at: string; response: string; companions: number }[]
  congratulations?: string
}
export interface GuestMessage extends CustomerGuestbookMessage { isRead: boolean; isPrivate: boolean; guestNameEn?: string; messageEn?: string; guestId?: string; source?: 'rsvp' | 'guestbook' | 'invitation'; isApproved?: boolean; updatedAt?: string; readAt?: string | null; deletedAt?: string | null }
export interface DashboardInteraction {
  id: string
  invitationId: string
  kind: 'view' | 'map' | 'share' | 'calendar'
  visitorId: string
  at: string
}
export interface DashboardActivity {
  id: string
  invitationId: string
  kind: 'attending' | 'declined' | 'maybe' | 'edited' | 'message' | 'checkin' | 'status' | 'capacity'
  guestId?: string
  messageId?: string
  guestName: string
  guestNameEn?: string
  companions: number
  at: string
}
export interface InvitationAnalytics {
  visits: number
  estimatedUnique: number
  lastSevenDays: number
  daily: { date: string; views: number; responses: number }[]
  hours: { hour: number; views: number }[]
  map: number
  share: number
  calendar: number
  opened?: number
  copied?: number
  received?: number
  congratulations?: number
  breakdown?: { type: string; value: number }[]
  insights?: { key: string; count: number; hour?: number }[]
}
export interface AttendanceSummary {
  total: number
  attending: number
  declined: number
  maybe: number
  pending: number
  companions: number
  expected: number
  checkedIn: number
  denominator: number
  hasGuestList: boolean
  registered?: number
  received?: number
}
export interface CustomerWorkspaceData {
  invitation: CustomerEvent
  guests: GuestResponse[]
  messages: GuestMessage[]
  activity: DashboardActivity[]
  attendance: AttendanceSummary
  analytics: InvitationAnalytics
  deletedGuests?: GuestResponse[]
  deletedMessages?: GuestMessage[]
}
export interface DashboardFixtures {
  customers: CustomerProfile[]
  invitations: CustomerEvent[]
  guests: DashboardGuest[]
  rsvps: DashboardRsvp[]
  messages: GuestMessage[]
  interactions: DashboardInteraction[]
  notifications: (CustomerNotification & { invitationId?: string })[]
}
