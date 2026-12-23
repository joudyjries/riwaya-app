import { z } from 'zod'
import type { CentralInvitationSeed } from '../central-data'
import type { CustomerEvent, DashboardGuest, DashboardRsvp, GuestMessage } from '@/features/customer/dashboard-types'
import type { CustomerNotification, CustomerProfile } from '@/types/customer'

export const analyticsTypes = ['invitation_viewed', 'invitation_opened', 'rsvp_started', 'rsvp_submitted', 'rsvp_updated', 'congratulations_submitted', 'guestbook_submitted', 'map_clicked', 'calendar_clicked', 'share_clicked', 'link_copied', 'music_played', 'gallery_opened', 'video_played', 'invitation_completed'] as const
export const analyticsEventSchema = z.object({ id: z.string().min(1), invitationId: z.string().min(1), type: z.enum(analyticsTypes), createdAt: z.string(), visitorId: z.string().optional(), linkGuestId: z.string().optional(), dedupeKey: z.string().optional() })
export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>
export const guestInputSchema = z.object({ name: z.string().trim().min(2).max(140), nameEn: z.string().max(140).optional(), phone: z.string().max(40), email: z.string().email().or(z.literal('')), response: z.enum(['pending', 'attending', 'declined', 'maybe']), companions: z.array(z.object({ id: z.string(), name: z.string().max(120), confirmed: z.boolean() })).max(20), internalNote: z.string().max(2000).optional() })
export const capacitySchema = z.object({ capacity: z.number().int().min(0).max(1000000).nullable(), seatsPerTable: z.number().int().min(1).max(1000).nullable(), reserve: z.number().int().min(0).max(100000).default(0) })
export type CapacitySettings = z.infer<typeof capacitySchema>
export interface UnifiedInvitation extends CentralInvitationSeed { dashboard: Omit<CustomerEvent, 'event' | 'status' | 'expiresAt'>; createdAt: string; updatedAt: string; publishedAt?: string; aliases?: string[] }
export interface UnifiedGuest extends DashboardGuest { updatedAt: string; registered: boolean; internalNote: string; plusOneAllowed: number; linkType: 'public' | 'personal' | 'manual' }
export interface RsvpResponse extends DashboardRsvp { createdAt: string; updatedAt: string; deletedAt?: string | null }
export interface UnifiedMessage extends GuestMessage { updatedAt: string; source: 'rsvp' | 'guestbook' | 'invitation'; isApproved: boolean; sourceId?: string }
export type NotificationKind = 'rsvp_new' | 'rsvp_updated' | 'declined' | 'congratulations' | 'private_message' | 'status' | 'capacity'
export interface Notification extends CustomerNotification { invitationId: string; kind: NotificationKind; entityId?: string; updatedAt: string; readAt?: string | null }
export interface ActivityLog { id: string; invitationId: string; guestId?: string; messageId?: string; kind: 'attending' | 'declined' | 'maybe' | 'edited' | 'message' | 'checkin' | 'status' | 'capacity'; guestName: string; guestNameEn?: string; companions: number; at: string; response?: string }
export interface CheckInRecord { id: string; invitationId: string; guestId: string; createdAt: string; deletedAt?: string | null }
export interface ModificationRequest { id: string; customerId: string; invitationId: string; type: string; subject: string; message: string; additional: string; status: 'open' | 'in_review' | 'resolved'; createdAt: string; updatedAt: string; attachment?: { name: string; size: number; type: string } }
export interface InvitationPreferences extends CapacitySettings { id: string; customerId: string; invitationId: string; updatedAt: string }
export interface MockTables {
  customers: Record<string, CustomerProfile>
  invitations: Record<string, UnifiedInvitation>
  guests: Record<string, UnifiedGuest>
  rsvps: Record<string, RsvpResponse>
  messages: Record<string, UnifiedMessage>
  analytics: Record<string, AnalyticsEvent>
  notifications: Record<string, Notification>
  activities: Record<string, ActivityLog>
  checkins: Record<string, CheckInRecord>
  requests: Record<string, ModificationRequest>
  preferences: Record<string, InvitationPreferences>
}
export type TableName = keyof MockTables
export type MockChanges = { [K in TableName]?: MockTables[K] }
export interface MockOperation { id: string; at: string; changes: MockChanges }
export interface MockDatabase extends MockTables { schemaVersion: 2; seedAt: string; versions: Record<string, string>; applied: Record<string, true> }
export const tableNames: TableName[] = ['customers', 'invitations', 'guests', 'rsvps', 'messages', 'analytics', 'notifications', 'activities', 'checkins', 'requests', 'preferences']
