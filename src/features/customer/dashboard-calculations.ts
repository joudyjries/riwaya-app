import type { AttendanceSummary, CustomerEvent, DashboardActivity, DashboardGuest, DashboardInteraction, DashboardRsvp, GuestMessage, GuestResponse, InvitationAnalytics } from './dashboard-types'

export function resolveResponses(guests: DashboardGuest[], rsvps: DashboardRsvp[]): GuestResponse[] {
  const latest = new Map<string, DashboardRsvp>()
  for (const rsvp of rsvps) {
    const key = `${rsvp.invitationId}:${rsvp.guestId}`
    const previous = latest.get(key)
    if (!previous || previous.at <= rsvp.at) latest.set(key, rsvp)
  }
  return guests.map((guest) => {
    const rsvp = latest.get(`${guest.invitationId}:${guest.id}`)
    return { ...guest, response: rsvp?.response ?? 'pending', companions: rsvp?.companions ?? [], respondedAt: rsvp?.at }
  })
}

export function summarizeAttendance(guests: GuestResponse[], hasGuestList: boolean): AttendanceSummary {
  const submitted = guests.filter((guest) => guest.response !== 'pending')
  const attending = submitted.filter((guest) => guest.response === 'attending')
  const companions = attending.reduce((total, guest) => total + guest.companions.filter((companion) => companion.confirmed).length, 0)
  return {
    total: guests.length, attending: attending.length,
    declined: submitted.filter((guest) => guest.response === 'declined').length,
    maybe: submitted.filter((guest) => guest.response === 'maybe').length,
    pending: hasGuestList ? guests.filter((guest) => guest.response === 'pending').length : 0,
    companions, expected: attending.length + companions,
    checkedIn: guests.filter((guest) => guest.checkedIn).length,
    denominator: hasGuestList ? guests.length : submitted.length, hasGuestList,
  }
}

export function dateKey(date: Date) { return date.toISOString().slice(0, 10) }
export function daysToEvent(date: string, now = new Date()): number {
  // Calendar days in the event's time zone, unaffected by the browser's locale.
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000)
}
export function canShareInvitation(invitation: Pick<CustomerEvent, 'status' | 'slug' | 'expiresAt'>, now = new Date()): boolean {
  return Boolean(invitation.slug && ['published', 'memory_mode'].includes(invitation.status) && (!invitation.expiresAt || Date.parse(invitation.expiresAt) > now.getTime()))
}

export function summarizeAnalytics(interactions: DashboardInteraction[], guests: GuestResponse[], now = new Date()): InvitationAnalytics {
  const views = interactions.filter((item) => item.kind === 'view')
  const hourFormatter = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Damascus' })
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, views: 0 }))
  for (const view of views) hours[Number(hourFormatter.format(new Date(view.at)))].views++
  const daily = Array.from({ length: 14 }, (_, index) => {
    const date = dateKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 13 + index)))
    return { date, views: views.filter((item) => item.at.startsWith(date)).length, responses: guests.filter((guest) => guest.respondedAt?.startsWith(date) && guest.response !== 'pending').length }
  })
  return {
    visits: views.length, estimatedUnique: new Set(views.map((view) => view.visitorId)).size,
    lastSevenDays: daily.slice(-7).reduce((sum, day) => sum + day.views, 0), daily,
    hours,
    map: interactions.filter((item) => item.kind === 'map').length,
    share: interactions.filter((item) => item.kind === 'share').length,
    calendar: interactions.filter((item) => item.kind === 'calendar').length,
  }
}

export function buildActivity(rsvps: DashboardRsvp[], guests: DashboardGuest[], messages: GuestMessage[]): DashboardActivity[] {
  const activities: DashboardActivity[] = rsvps.filter((rsvp) => rsvp.response !== 'pending').map((rsvp) => {
    const guest = guests.find((item) => item.id === rsvp.guestId && item.invitationId === rsvp.invitationId)
    return { id: rsvp.id, invitationId: rsvp.invitationId, kind: rsvps.some((item) => item.guestId === rsvp.guestId && item.invitationId === rsvp.invitationId && item.at < rsvp.at) ? 'edited' : rsvp.response as DashboardActivity['kind'], guestName: guest?.name ?? '', guestNameEn: guest?.nameEn, companions: rsvp.companions.filter((item) => item.confirmed).length, at: rsvp.at }
  })
  for (const message of messages) activities.push({ id: message.id, invitationId: message.invitationId, kind: 'message', guestName: message.guestName, guestNameEn: message.guestNameEn, companions: 0, at: message.createdAt })
  return activities.sort((first, second) => second.at.localeCompare(first.at))
}
