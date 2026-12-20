import { z } from 'zod'

import { invitationFeatureSchema, invitationSectionSchema, invitationThemeSchema } from '@/types/invitation'
import { localizedTextSchema, type InvitationTemplate, type LocalizedText, type TemplateLanguage } from '@/types/template'

export const invitationLifecycleStatusSchema = z.enum(['draft', 'scheduled', 'published', 'suspended', 'expired', 'archived', 'memory_mode'])
export const invitationAccessModeSchema = z.enum(['public', 'personal', 'preview'])
export const invitationGuestResponseSchema = z.enum(['attending', 'declined', 'maybe'])

export const invitationEventSchema = z.object({
  hostNames: localizedTextSchema,
  title: localizedTextSchema,
  date: z.string().min(1),
  time: z.string().min(1),
  venue: localizedTextSchema,
  address: localizedTextSchema,
  mapUrl: z.string().url().or(z.literal('')),
  invitationText: localizedTextSchema,
  guestNotes: z.object({ ar: z.string(), en: z.string() }),
  timeline: z.object({ id: z.string().min(1), time: z.string(), title: localizedTextSchema, description: localizedTextSchema }).array(),
})

export const invitationGuestViewSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email().or(z.literal('')),
  phone: z.string(),
  response: z.enum(['pending', 'attending', 'declined', 'maybe']),
  plusOneAllowed: z.number().int().nonnegative(),
  companionNames: z.string().array(),
  personalToken: z.string().min(12).optional(),
  message: z.string(),
  checkedIn: z.boolean(),
})

export const invitationVisualTokensSchema = z.object({
  shellClass: z.string(),
  surfaceClass: z.string(),
  accentHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accentSoftHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  headingClass: z.string(),
  bodyClass: z.string(),
  ornament: z.enum(['frame', 'line', 'petal', 'grid', 'halo']),
})

export const invitationMediaSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['image', 'video', 'audio']),
  url: z.string().min(1),
  alt: localizedTextSchema,
  mimeType: z.string().optional(),
})

export const invitationGuestbookMessageSchema = z.object({
  id: z.string().min(1),
  invitationId: z.string().min(1),
  guestId: z.string().optional(),
  guestName: z.string().min(1),
  message: z.string().trim().min(2).max(600),
  isPrivate: z.boolean(),
  isVisible: z.boolean(),
  isApproved: z.boolean(),
  createdAt: z.string().min(1),
})

export const invitationCheckInSchema = z.object({
  invitationId: z.string().min(1),
  guestId: z.string().optional(),
  personalToken: z.string().optional(),
  manualName: z.string().trim().optional(),
})

export const invitationRsvpRequestSchema = z.object({
  invitationId: z.string().min(1),
  guestToken: z.string().optional(),
  guestName: z.string().trim().min(2).max(120),
  response: invitationGuestResponseSchema,
  companionCount: z.number().int().min(0).max(10),
  companionNames: z.string().array().max(10),
  note: z.string().trim().max(500),
  congratulations: z.string().trim().max(600),
})

export const invitationGuestbookRequestSchema = z.object({
  invitationId: z.string().min(1),
  guestToken: z.string().optional(),
  guestName: z.string().trim().min(2).max(120),
  message: z.string().trim().min(2).max(600),
  isPrivate: z.boolean(),
})

export const invitationVisitRequestSchema = z.object({
  invitationId: z.string().min(1),
  visitorKey: z.string().max(120).optional(),
})

export const invitationApiErrorSchema = z.object({
  code: z.enum(['NOT_FOUND', 'INVALID_TOKEN', 'UNAVAILABLE', 'EXPIRED', 'PASSWORD_REQUIRED', 'VALIDATION_ERROR', 'RATE_LIMITED', 'CONFLICT', 'NETWORK_ERROR']),
  message: z.string(),
  status: z.number().int().positive(),
})

export interface InvitationRegistryTemplate {
  id: string
  version: string
  kind: 'internal' | 'external'
  adapterKey: string
}

export interface InvitationRenderData {
  id: string
  slug: string
  lifecycleStatus: z.infer<typeof invitationLifecycleStatusSchema>
  accessMode: z.infer<typeof invitationAccessModeSchema>
  template: InvitationTemplate
  templateVersion: string
  event: z.infer<typeof invitationEventSchema>
  theme: z.infer<typeof invitationThemeSchema>
  sections: z.infer<typeof invitationSectionSchema>[]
  enabledFeatures: z.infer<typeof invitationFeatureSchema>[]
  media: z.infer<typeof invitationMediaSchema>[]
  visual: z.infer<typeof invitationVisualTokensSchema>
  guest?: z.infer<typeof invitationGuestViewSchema>
  guestbook: z.infer<typeof invitationGuestbookMessageSchema>[]
  isPasswordProtected: boolean
  guestbookRequiresApproval: boolean
  allowGuestbook: boolean
  maxCompanions: number
  expiresAt?: string
  memoryMessage?: LocalizedText
  viewCount: number
}

export type InvitationLifecycleStatus = z.infer<typeof invitationLifecycleStatusSchema>
export type InvitationAccessMode = z.infer<typeof invitationAccessModeSchema>
export type InvitationGuestResponse = z.infer<typeof invitationGuestResponseSchema>
export type InvitationEvent = z.infer<typeof invitationEventSchema>
export type InvitationGuestView = z.infer<typeof invitationGuestViewSchema>
export type InvitationVisualTokens = z.infer<typeof invitationVisualTokensSchema>
export type InvitationMedia = z.infer<typeof invitationMediaSchema>
export type InvitationGuestbookMessage = z.infer<typeof invitationGuestbookMessageSchema>
export type InvitationCheckInRequest = z.infer<typeof invitationCheckInSchema>
export type InvitationRsvpRequest = z.infer<typeof invitationRsvpRequestSchema>
export type InvitationGuestbookRequest = z.infer<typeof invitationGuestbookRequestSchema>
export type InvitationVisitRequest = z.infer<typeof invitationVisitRequestSchema>
export type InvitationApiError = z.infer<typeof invitationApiErrorSchema>
export type InvitationLanguage = TemplateLanguage
