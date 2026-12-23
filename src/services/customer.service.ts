import { sumMoney } from '@/config/currency'
import { getAdminSnapshot } from '@/services/admin.service'
import { useAdminStore } from '@/stores/admin.store'
import { useCustomerStore } from '@/stores/customer.store'
import { useInvitationRuntimeStore } from '@/stores/invitation-runtime.store'
import { useCustomerDashboardStore } from '@/stores/customer-dashboard.store'
import type { AdminInvitationRecord, AdminPayment, GuestRecord } from '@/types/admin'
import type { CustomerDashboardData, CustomerGuestbookMessage, CustomerSupportRequest } from '@/types/customer'

const wait = <T>(value: T) => Promise.resolve(value)
const currentCustomerId = () => useCustomerDashboardStore.getState().demoCustomerId

function customerInvitations() {
  return getAdminSnapshot().invitations.filter((item) => item.customerId === currentCustomerId())
}

function customerOrders() {
  return getAdminSnapshot().orders.filter((item) => item.customerId === currentCustomerId())
}

function customerGuests(invitations: AdminInvitationRecord[]) {
  const state = getAdminSnapshot()
  const invitationIds = new Set(invitations.map((item) => item.id))
  const base = state.guests.filter((item) => invitationIds.has(item.invitationId))
  const runtime = useInvitationRuntimeStore.getState().guests.flatMap((guest) => {
    const invitation = invitations.find((item) => item.id === guest.invitationId || item.slug === useInvitationRuntimeStore.getState().invitations.find((entry) => entry.id === guest.invitationId)?.slug)
    if (!invitation) return []
    return [{ id: guest.id, invitationId: invitation.id, invitationSlug: invitation.slug, name: guest.name, email: guest.email, phone: guest.phone, response: guest.response, plusOne: guest.companionNames.length > 0, message: guest.message, respondedAt: guest.response === 'pending' ? undefined : new Date().toISOString().slice(0, 10), group: undefined, personalToken: guest.personalToken, checkedIn: guest.checkedIn, createdAt: new Date().toISOString().slice(0, 10) } satisfies GuestRecord]
  })
  const merged = [...runtime, ...base]
  return merged.filter((guest, index, list) => list.findIndex((candidate) => candidate.invitationId === guest.invitationId && ((candidate.email && candidate.email === guest.email) || candidate.name === guest.name)) === index)
}

function assertInvitation(id: string) {
  const invitation = customerInvitations().find((item) => item.id === id)
  if (!invitation) throw new Error('customer.invitationNotFound')
  return invitation
}

function assertOrder(id: string) {
  const order = customerOrders().find((item) => item.id === id)
  if (!order) throw new Error('customer.orderNotFound')
  return order
}

export async function getCustomerDashboard(): Promise<CustomerDashboardData> {
  const customerId = currentCustomerId()
  const state = getAdminSnapshot()
  const invitations = state.invitations.filter((item) => item.customerId === customerId)
  const orders = state.orders.filter((item) => item.customerId === customerId)
  const invitationIds = new Set(invitations.map((item) => item.id))
  const guests = customerGuests(invitations)
  const rsvp = {
    total: guests.length,
    attending: guests.filter((item) => item.response === 'attending').length,
    declined: guests.filter((item) => item.response === 'declined').length,
    pending: guests.filter((item) => item.response === 'pending').length,
    maybe: guests.filter((item) => item.response === 'maybe').length,
    expectedPeople: guests.reduce((sum, item) => sum + (item.response === 'attending' ? 1 + Number(item.plusOne) : 0), 0),
  }
  const upcoming = invitations.filter((item) => item.eventDate && new Date(item.eventDate).getTime() >= Date.now()).sort((first, second) => (first.eventDate ?? '').localeCompare(second.eventDate ?? ''))[0]
  const payments = state.payments.filter((item) => orders.some((order) => order.id === item.orderId))
  const recentGuestbook = useCustomerStore.getState().guestbook.filter((item) => invitationIds.has(item.invitationId) && !item.isArchived).slice(0, 3)
  return wait({ invitationsCount: invitations.length, activeInvitations: invitations.filter((item) => !['archived', 'expired'].includes(item.publicationStatus)).length, activeOrders: orders.filter((item) => !['completed', 'cancelled'].includes(item.status)).length, totalGuests: guests.length, rsvp, upcomingInvitationId: upcoming?.id, upcomingEventTitle: upcoming?.eventTitle, upcomingEventDate: upcoming?.eventDate, upcomingEventVenue: upcoming?.eventVenue, recentGuestbook, outstandingAmount: sumMoney(orders.map((item) => item.dueAmount)), paidAmount: sumMoney(payments.filter((item) => ['paid', 'partial'].includes(item.status)).map((item) => item.amount)) })
}

export async function getCustomerInvitations() {
  return wait(customerInvitations())
}

export async function getCustomerInvitation(id: string) {
  return wait(assertInvitation(id))
}

export async function getCustomerOrders() {
  return wait(customerOrders())
}

export async function getCustomerOrder(id: string) {
  return wait(assertOrder(id))
}

export async function getCustomerGuests(invitationId: string) {
  assertInvitation(invitationId)
  return wait(customerGuests(customerInvitations()).filter((item) => item.invitationId === invitationId))
}

export async function getCustomerPayments() {
  const orders = customerOrders()
  return wait(getAdminSnapshot().payments.filter((item) => orders.some((order) => order.id === item.orderId)))
}

export async function requestInvitationEdit(invitationId: string, subject: string, message: string) {
  assertInvitation(invitationId)
  const request: CustomerSupportRequest = { id: `support-${Date.now()}`, customerId: currentCustomerId(), invitationId, subject, message, status: 'open', createdAt: new Date().toISOString() }
  useCustomerStore.getState().addSupportRequest(request)
  return wait(request)
}

export async function requestOrderSupport(orderId: string, subject: string, message: string) {
  assertOrder(orderId)
  const request: CustomerSupportRequest = { id: `support-${Date.now()}`, customerId: currentCustomerId(), orderId, subject, message, status: 'open', createdAt: new Date().toISOString() }
  useCustomerStore.getState().addSupportRequest(request)
  return wait(request)
}

export async function updateCustomerInvitation(id: string, patch: Partial<AdminInvitationRecord>) {
  assertInvitation(id)
  useAdminStore.getState().updateInvitation(id, patch)
  return getCustomerInvitation(id)
}

export async function approveCustomerOrder(id: string) {
  const order = assertOrder(id)
  useAdminStore.getState().updateOrder(id, { status: 'completed', adminNotes: `${order.adminNotes} Approved by customer.`.trim(), statusHistory: [...order.statusHistory, { status: 'completed', at: new Date().toISOString().slice(0, 10), note: 'Customer approval recorded in demo workspace.' }] })
  return getCustomerOrder(id)
}

export async function archiveCustomerInvitation(id: string) {
  assertInvitation(id)
  return updateCustomerInvitation(id, { publicationStatus: 'archived', invitationStatus: 'archived' })
}

export async function extendCustomerInvitation(id: string) {
  const invitation = assertInvitation(id)
  const current = invitation.expiresAt ? new Date(invitation.expiresAt) : new Date()
  current.setMonth(current.getMonth() + 3)
  return updateCustomerInvitation(id, { expiresAt: current.toISOString().slice(0, 10) })
}

export function addCustomerGuest(guest: GuestRecord) {
  assertInvitation(guest.invitationId)
  useAdminStore.getState().addGuest(guest)
  return guest
}

export function updateCustomerGuest(id: string, patch: Partial<GuestRecord>) {
  const guest = getAdminSnapshot().guests.find((item) => item.id === id)
  if (!guest || !customerInvitations().some((item) => item.id === guest.invitationId)) throw new Error('customer.guestNotFound')
  useAdminStore.getState().updateGuest(id, patch)
}

export function removeCustomerGuest(id: string) {
  const guest = getAdminSnapshot().guests.find((item) => item.id === id)
  if (!guest || !customerInvitations().some((item) => item.id === guest.invitationId)) throw new Error('customer.guestNotFound')
  useAdminStore.getState().removeGuest(id)
}

export function recordCustomerPayment(payment: AdminPayment) {
  assertOrder(payment.orderId)
  useAdminStore.getState().addPayment(payment)
  return payment
}

export function getCustomerShareStats(invitationId: string) {
  const invitation = assertInvitation(invitationId)
  const guests = customerGuests(customerInvitations()).filter((item) => item.invitationId === invitationId)
  return { views: invitation.viewCount, personalLinks: guests.length, lastSharedAt: invitation.updatedAt }
}

export type CustomerInvitation = Awaited<ReturnType<typeof getCustomerInvitation>>
export type CustomerOrder = Awaited<ReturnType<typeof getCustomerOrder>>
export type CustomerGuest = Awaited<ReturnType<typeof getCustomerGuests>>[number]
export type CustomerPayment = Awaited<ReturnType<typeof getCustomerPayments>>[number]
export type CustomerGuestbook = CustomerGuestbookMessage
