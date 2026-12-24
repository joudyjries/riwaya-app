import { getTemplateConfiguration } from '@/features/invitations/template-adapter'
import { creationTemplateCatalog } from '@/features/invitations/creation-templates'
import { createId } from '@/lib/id'
import { useInvitationRuntimeStore } from '@/stores/invitation-runtime.store'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { invitationApiErrorSchema, invitationCheckInSchema, invitationGuestbookRequestSchema, invitationRsvpRequestSchema, invitationVisitRequestSchema, type InvitationAccessMode, type InvitationApiError, type InvitationCheckInRequest, type InvitationEvent, type InvitationGuestbookMessage, type InvitationGuestbookRequest, type InvitationGuestView, type InvitationRenderData, type InvitationRsvpRequest, type InvitationVisitRequest } from '@/types/invitation-engine'
import { rememberedGuestToken, submitUnifiedRsvp, submitUnifiedGuestbook, trackInvitationEvent } from '@/services/mock-interactions.service'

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
  shellClass: 'bg-[#241230] text-[#FFF7EA]',
  surfaceClass: 'bg-[#392047]',
  accentHex: '#B9985E',
  accentSoftHex: '#F4D9A4',
  headingClass: 'font-display',
  bodyClass: 'font-sans',
  ornament: 'frame' as const,
}

function apiError(code: InvitationApiError['code'], message: string, status: number) {
  return new InvitationEngineError(invitationApiErrorSchema.parse({ code, message, status }))
}

function getSeed(slug: string) {
  return Object.values(useInvitationDataStore.getState().data.invitations).find((item) => item.slug === slug || item.aliases?.includes(slug))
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

function getVisibleGuestbook(invitationId: string) {
  return useInvitationRuntimeStore.getState().guestbook.filter((message) => message.invitationId === invitationId && message.isApproved && message.isVisible && !message.isPrivate)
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
    guestbook: getVisibleGuestbook(seed.id),
    isPasswordProtected: seed.isPasswordProtected,
    guestbookRequiresApproval: seed.guestbookRequiresApproval,
    allowGuestbook: seed.allowGuestbook,
    maxCompanions: guest ? Math.min(seed.maxCompanions, guest.plusOneAllowed) : seed.maxCompanions,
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
  if (mode === 'personal' && !seed.enabledFeatures.includes('personalized_links')) return { kind: 'invalid_token', message: 'invitation.access.invalidToken' }
  const guest = mode === 'personal' ? getGuest(seed.id, options.token) : mode === 'public' ? getGuest(seed.id, rememberedGuestToken(seed.id)) : undefined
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

export async function submitInvitationRsvp(input: InvitationRsvpRequest): Promise<InvitationRsvpResult> {
  const parsed = invitationRsvpRequestSchema.safeParse(input)
  if (!parsed.success) throw apiError('VALIDATION_ERROR', 'invitation.rsvp.validationError', 422)
  const result = await submitUnifiedRsvp(parsed.data)
  const guest = useInvitationRuntimeStore.getState().guests.find((item) => item.id === result.guest.id)
  return { guest: toGuestView(guest)!, updated: result.updated }
}

export async function submitInvitationGuestbook(input: InvitationGuestbookRequest): Promise<InvitationGuestbookResult> {
  const parsed = invitationGuestbookRequestSchema.safeParse(input)
  if (!parsed.success) throw apiError('VALIDATION_ERROR', 'invitation.guestbook.validationError', 422)
  const result = await submitUnifiedGuestbook(parsed.data)
  return { message: result.message, moderationRequired: result.moderationRequired }
}

export async function checkInInvitationGuest(input: InvitationCheckInRequest): Promise<InvitationCheckInResult> {
  const parsed = invitationCheckInSchema.safeParse(input)
  if (!parsed.success) throw apiError('VALIDATION_ERROR', 'invitation.checkIn.invalidRequest', 422)
  const request = parsed.data
  const runtime = useInvitationRuntimeStore.getState()
  const matches = runtime.guests.filter((item) => item.invitationId === request.invitationId && (request.personalToken ? item.personalToken === request.personalToken : request.guestId ? item.id === request.guestId : item.name.toLowerCase() === request.manualName?.trim().toLowerCase()))
  if (matches.length !== 1) throw apiError('INVALID_TOKEN', 'invitation.checkIn.guestNotFound', 404)
  const guest = matches[0]
  if (guest.response !== 'attending') throw apiError('VALIDATION_ERROR', 'invitation.checkIn.invalidRequest', 409)
  const previous = runtime.checkIns.find((item) => item.guestId === guest.id && item.invitationId === request.invitationId)
  if (previous) return { guest, checkedInAt: previous.checkedInAt, alreadyCheckedIn: true }
  const checkedInAt = new Date().toISOString()
  runtime.addCheckIn({ id: createId('checkin'), invitationId: guest.invitationId, guestId: guest.id, checkedInAt })
  return { guest: { ...guest, checkedIn: true }, checkedInAt, alreadyCheckedIn: false }
}

export async function recordInvitationVisit(input: InvitationVisitRequest & { mode?: 'public' | 'personal' | 'preview'; guestId?: string }) {
  const parsed = invitationVisitRequestSchema.safeParse(input)
  if (!parsed.success) return false
  return trackInvitationEvent(parsed.data.invitationId, 'invitation_viewed', { once: true, mode: input.mode, guestId: input.guestId })
}
export function getInvitationById(id: string) {
  return useInvitationRuntimeStore.getState().invitations.find((item) => item.id === id)
}

export type { InvitationEvent }
