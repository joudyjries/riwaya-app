import { getTemplateConfiguration } from '@/features/invitations/template-adapter'
import { creationTemplateCatalog } from '@/features/invitations/creation-templates'
import { createId } from '@/lib/id'
import { useInvitationRuntimeStore } from '@/stores/invitation-runtime.store'
import { invitationApiErrorSchema, invitationCheckInSchema, invitationGuestbookRequestSchema, invitationGuestbookMessageSchema, invitationRsvpRequestSchema, invitationVisitRequestSchema, type InvitationAccessMode, type InvitationApiError, type InvitationCheckInRequest, type InvitationEvent, type InvitationGuestbookMessage, type InvitationGuestbookRequest, type InvitationGuestView, type InvitationRenderData, type InvitationRsvpRequest, type InvitationVisitRequest } from '@/types/invitation-engine'
import type { GuestRecord } from '@/types/admin'

export type InvitationResolution =
  | { kind: 'ready'; data: InvitationRenderData }
  | { kind: 'not_found'; message: string }
  | { kind: 'invalid_token'; message: string }
  | { kind: 'unavailable'; status: InvitationRenderData['lifecycleStatus']; message: string }
  | { kind: 'password_required'; message: string }
  | { kind: 'preview_protected'; message: string }

export interface InvitationRsvpResult {
  guest: InvitationGuestView
  updated: boolean
}

export interface InvitationGuestbookResult {
  message: InvitationGuestbookMessage
  moderationRequired: boolean
}

export interface InvitationCheckInResult {
  guest: InvitationGuestView
  checkedInAt: string
  alreadyCheckedIn: boolean
}

export class InvitationEngineError extends Error {
  readonly api: InvitationApiError

  constructor(error: InvitationApiError) {
    super(error.message)
    this.name = 'InvitationEngineError'
    this.api = error
  }
}

const defaultVisual = {
  shellClass: 'bg-[#21192D] text-[#F8F4EE]',
  surfaceClass: 'bg-[#3D2B49]',
  accentHex: '#C6A66B',
  accentSoftHex: '#E5CFA3',
  headingClass: 'font-display',
  bodyClass: 'font-sans',
  ornament: 'frame' as const,
}

function apiError(code: InvitationApiError['code'], message: string, status: number) {
  return new InvitationEngineError(invitationApiErrorSchema.parse({ code, message, status }))
}

function getSeed(slug: string) {
  return useInvitationRuntimeStore.getState().invitations.find((item) => item.slug === slug)
}

function getTemplate(templateId: string) {
  return creationTemplateCatalog.find((item) => item.id === templateId)
}

function isExpired(expiresAt?: string) {
  return Boolean(expiresAt && new Date(expiresAt).getTime() < Date.now())
}

function resolveLifecycle(seed: ReturnType<typeof getSeed>) {
  if (!seed) return undefined
  if (seed.lifecycleStatus === 'published' && isExpired(seed.expiresAt)) return 'expired' as const
  return seed.lifecycleStatus
}

function getGuest(seedId: string, token?: string) {
  if (!token) return undefined
  return useInvitationRuntimeStore.getState().guests.find((guest) => guest.invitationId === seedId && guest.personalToken === token)
}

function toGuestView(guest: ReturnType<typeof getGuest>): InvitationGuestView | undefined {
  if (!guest) return undefined
  return {
    id: guest.id,
    name: guest.name,
    email: guest.email,
    phone: guest.phone,
    response: guest.response,
    plusOneAllowed: guest.plusOneAllowed,
    companionNames: guest.companionNames,
    personalToken: guest.personalToken,
    message: guest.message,
    checkedIn: guest.checkedIn,
  }
}

function getVisibleGuestbook(invitationId: string, guestId?: string) {
  return useInvitationRuntimeStore.getState().guestbook.filter((message) => message.invitationId === invitationId && message.isApproved && message.isVisible && (!message.isPrivate || message.guestId === guestId))
}

function buildRenderData(seed: NonNullable<ReturnType<typeof getSeed>>, mode: InvitationAccessMode, guest?: InvitationGuestView): InvitationRenderData | null {
  const template = getTemplate(seed.templateId)
  if (!template) return null
  const config = getTemplateConfiguration(template)
  const lifecycleStatus = resolveLifecycle(seed) ?? seed.lifecycleStatus
  const sections = seed.sections.map((section) => ({ ...section, visible: section.visible && config.sections.some((configured) => configured.id === section.id && configured.visible) })).sort((first, second) => first.order - second.order)
  return {
    id: seed.id,
    slug: seed.slug,
    lifecycleStatus,
    accessMode: mode,
    template,
    templateVersion: seed.templateVersion,
    event: seed.event,
    theme: seed.theme,
    sections,
    enabledFeatures: seed.enabledFeatures,
    media: seed.media,
    visual: defaultVisual,
    guest,
    guestbook: getVisibleGuestbook(seed.id, guest?.id),
    isPasswordProtected: seed.isPasswordProtected,
    guestbookRequiresApproval: seed.guestbookRequiresApproval,
    allowGuestbook: seed.allowGuestbook,
    maxCompanions: seed.maxCompanions,
    expiresAt: seed.expiresAt,
    memoryMessage: seed.memoryMessage,
    viewCount: seed.viewCount,
  }
}

function unavailableMessage(status: InvitationRenderData['lifecycleStatus']) {
  return `invitation.lifecycle.${status}`
}

export async function resolveInvitation(slug: string, options: { mode?: InvitationAccessMode; token?: string; previewKey?: string } = {}): Promise<InvitationResolution> {
  const mode = options.mode ?? 'public'
  const seed = getSeed(slug)
  if (!seed) return { kind: 'not_found', message: 'invitation.access.notFound' }
  if (mode === 'preview' && options.previewKey !== 'riwaya-demo-preview') return { kind: 'preview_protected', message: 'invitation.access.previewProtected' }
  const lifecycle = resolveLifecycle(seed) ?? seed.lifecycleStatus
  const guest = mode === 'personal' ? getGuest(seed.id, options.token) : undefined
  if (mode === 'personal' && !guest) return { kind: 'invalid_token', message: 'invitation.access.invalidToken' }
  if (mode !== 'preview' && !['published', 'memory_mode'].includes(lifecycle)) return { kind: 'unavailable', status: lifecycle, message: unavailableMessage(lifecycle) }
  if (lifecycle === 'expired') return { kind: 'unavailable', status: lifecycle, message: unavailableMessage(lifecycle) }
  if (seed.isPasswordProtected && mode !== 'preview') return { kind: 'password_required', message: 'invitation.access.passwordRequired' }
  const data = buildRenderData(seed, mode, toGuestView(guest))
  if (!data) return { kind: 'not_found', message: 'invitation.access.notFound' }
  return { kind: 'ready', data }
}

export async function getPublicInvitation(slug: string) {
  return resolveInvitation(slug, { mode: 'public' })
}

export async function getPersonalInvitation(slug: string, token: string) {
  return resolveInvitation(slug, { mode: 'personal', token })
}

export async function getInvitationPreview(slug: string, previewKey: string) {
  return resolveInvitation(slug, { mode: 'preview', previewKey })
}

export async function getInvitationMedia(invitationId: string) {
  const seed = useInvitationRuntimeStore.getState().invitations.find((item) => item.id === invitationId)
  return seed?.media ?? []
}

async function syncGuestToSharedStores(seedId: string, guest: InvitationGuestView, congratulations?: string) {
  const seed = useInvitationRuntimeStore.getState().invitations.find((item) => item.id === seedId)
  if (!seed) return
  const adminModule = await import('@/stores/admin.store')
  const adminInvitation = adminModule.useAdminStore.getState().invitations.find((item) => item.slug === seed.slug)
  if (adminInvitation) {
    const state = adminModule.useAdminStore.getState()
    const existing = state.guests.find((item) => item.invitationId === adminInvitation.id && (item.email === guest.email || item.name === guest.name))
    const adminGuest: GuestRecord = {
      id: existing?.id ?? createId('guest'), invitationId: adminInvitation.id, invitationSlug: adminInvitation.slug, name: guest.name, email: guest.email, phone: guest.phone,
      response: guest.response === 'attending' || guest.response === 'declined' || guest.response === 'maybe' ? guest.response : 'pending', plusOne: guest.companionNames.length > 0, message: guest.message, respondedAt: new Date().toISOString().slice(0, 10), group: existing?.group, personalToken: guest.personalToken, checkedIn: guest.checkedIn, createdAt: existing?.createdAt ?? new Date().toISOString().slice(0, 10),
    }
    if (existing) state.updateGuest(existing.id, adminGuest)
    else state.addGuest(adminGuest)
    const updatedGuests = adminModule.useAdminStore.getState().guests
    adminModule.useAdminStore.getState().updateInvitation(adminInvitation.id, { rsvpCount: updatedGuests.filter((item) => item.invitationId === adminInvitation.id && item.response === 'attending').length, updatedAt: new Date().toISOString().slice(0, 10) })
  }
  if (congratulations?.trim()) {
    const customerModule = await import('@/stores/customer.store')
    if (seed.ownerCustomerId === customerModule.useCustomerStore.getState().customerId) {
      const current = customerModule.useCustomerStore.getState().guestbook
      if (!current.some((item) => item.guestName === guest.name && item.message === congratulations.trim())) {
        customerModule.useCustomerStore.getState().addGuestbookMessage({ id: createId('guestbook'), invitationId: seed.id, guestName: guest.name, message: congratulations.trim(), isVisible: !seed.guestbookRequiresApproval, isFavorite: false, isArchived: false, createdAt: new Date().toISOString() })
      }
    }
  }
}

export async function submitInvitationRsvp(input: InvitationRsvpRequest): Promise<InvitationRsvpResult> {
  const parsed = invitationRsvpRequestSchema.safeParse(input)
  if (!parsed.success) throw apiError('VALIDATION_ERROR', 'invitation.rsvp.validationError', 422)
  const request = parsed.data
  const seed = useInvitationRuntimeStore.getState().invitations.find((item) => item.id === request.invitationId)
  if (!seed) throw apiError('NOT_FOUND', 'invitation.access.notFound', 404)
  const lifecycle = resolveLifecycle(seed)
  if (!lifecycle || !['published', 'memory_mode'].includes(lifecycle) || lifecycle === 'memory_mode') throw apiError('UNAVAILABLE', 'invitation.rsvp.unavailable', 409)
  const tokenGuest = getGuest(seed.id, request.guestToken)
  if (request.guestToken && !tokenGuest) throw apiError('INVALID_TOKEN', 'invitation.access.invalidToken', 401)
  if (request.companionCount > seed.maxCompanions) throw apiError('VALIDATION_ERROR', 'invitation.rsvp.companionsLimit', 422)
  const current = tokenGuest
  const guest: InvitationGuestView = {
    id: current?.id ?? createId('guest'), name: request.guestName, email: current?.email ?? '', phone: current?.phone ?? '', response: request.response, plusOneAllowed: current?.plusOneAllowed ?? seed.maxCompanions, companionNames: request.companionNames.slice(0, request.companionCount), personalToken: current?.personalToken ?? `rwy_${createId('token')}`, message: request.note, checkedIn: current?.checkedIn ?? false,
  }
  useInvitationRuntimeStore.getState().upsertGuest({ ...guest, invitationId: seed.id })
  await syncGuestToSharedStores(seed.id, guest, request.congratulations)
  return { guest, updated: Boolean(current) }
}

function containsUnsafeContent(value: string) {
  return /<script|javascript:|onerror\s*=|onload\s*=/i.test(value)
}

export async function submitInvitationGuestbook(input: InvitationGuestbookRequest): Promise<InvitationGuestbookResult> {
  const parsed = invitationGuestbookRequestSchema.safeParse(input)
  if (!parsed.success || containsUnsafeContent(input.message)) throw apiError('VALIDATION_ERROR', 'invitation.guestbook.validationError', 422)
  const request = parsed.data
  const seed = useInvitationRuntimeStore.getState().invitations.find((item) => item.id === request.invitationId)
  if (!seed) throw apiError('NOT_FOUND', 'invitation.access.notFound', 404)
  if (!seed.allowGuestbook || ['expired', 'archived'].includes(resolveLifecycle(seed) ?? seed.lifecycleStatus)) throw apiError('UNAVAILABLE', 'invitation.guestbook.unavailable', 409)
  const guest = getGuest(seed.id, request.guestToken)
  if (request.guestToken && !guest) throw apiError('INVALID_TOKEN', 'invitation.access.invalidToken', 401)
  const message = invitationGuestbookMessageSchema.parse({ id: createId('message'), invitationId: seed.id, guestId: guest?.id, guestName: request.guestName, message: request.message, isPrivate: request.isPrivate, isVisible: !seed.guestbookRequiresApproval && !request.isPrivate, isApproved: !seed.guestbookRequiresApproval, createdAt: new Date().toISOString() })
  useInvitationRuntimeStore.getState().addGuestbookMessage(message)
  if (seed.ownerCustomerId === 'customer-01') {
    const customerModule = await import('@/stores/customer.store')
    customerModule.useCustomerStore.getState().addGuestbookMessage({ id: message.id, invitationId: seed.id, guestName: message.guestName, message: message.message, isVisible: message.isVisible, isFavorite: false, isArchived: false, createdAt: message.createdAt })
  }
  return { message, moderationRequired: seed.guestbookRequiresApproval }
}

export async function checkInInvitationGuest(input: InvitationCheckInRequest): Promise<InvitationCheckInResult> {
  const parsed = invitationCheckInSchema.safeParse(input)
  if (!parsed.success) throw apiError('VALIDATION_ERROR', 'invitation.checkIn.invalidRequest', 422)
  const request = parsed.data
  const seed = useInvitationRuntimeStore.getState().invitations.find((item) => item.id === request.invitationId)
  if (!seed) throw apiError('NOT_FOUND', 'invitation.access.notFound', 404)
  const runtime = useInvitationRuntimeStore.getState()
  const guest = request.personalToken ? runtime.guests.find((item) => item.invitationId === seed.id && item.personalToken === request.personalToken) : request.guestId ? runtime.guests.find((item) => item.invitationId === seed.id && item.id === request.guestId) : runtime.guests.find((item) => item.invitationId === seed.id && item.name.toLowerCase() === request.manualName?.toLowerCase())
  if (!guest) throw apiError('INVALID_TOKEN', 'invitation.checkIn.guestNotFound', 404)
  if (guest.checkedIn || runtime.checkIns.some((item) => item.guestId === guest.id)) return { guest: toGuestView(guest)!, checkedInAt: runtime.checkIns.find((item) => item.guestId === guest.id)?.checkedInAt ?? '', alreadyCheckedIn: true }
  const checkedInAt = new Date().toISOString()
  runtime.addCheckIn({ id: createId('checkin'), invitationId: seed.id, guestId: guest.id, checkedInAt })
  await syncGuestToSharedStores(seed.id, { ...toGuestView(guest)!, checkedIn: true })
  return { guest: { ...toGuestView(guest)!, checkedIn: true }, checkedInAt, alreadyCheckedIn: false }
}

export async function recordInvitationVisit(input: InvitationVisitRequest) {
  const parsed = invitationVisitRequestSchema.safeParse(input)
  if (!parsed.success) return false
  const request = parsed.data
  const key = `riwaya:visit:${request.invitationId}:${request.visitorKey ?? 'anonymous'}`
  if (typeof window !== 'undefined') {
    try {
      const previous = Number(window.localStorage.getItem(key) ?? 0)
      if (previous && Date.now() - previous < 60 * 60 * 1000) return false
      window.localStorage.setItem(key, String(Date.now()))
    } catch {
      // Local storage is an optional privacy-friendly de-duplication aid.
    }
  }
  useInvitationRuntimeStore.getState().addVisit({ invitationId: request.invitationId, visitorKey: request.visitorKey, visitedAt: new Date().toISOString() })
  return true
}

export function getInvitationById(id: string) {
  return useInvitationRuntimeStore.getState().invitations.find((item) => item.id === id)
}

export type { InvitationEvent }
