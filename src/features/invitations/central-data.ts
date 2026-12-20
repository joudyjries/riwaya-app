import { invitationEventSchema, invitationGuestbookMessageSchema, type InvitationEvent, type InvitationGuestView, type InvitationGuestbookMessage, type InvitationLifecycleStatus, type InvitationMedia } from '@/types/invitation-engine'
import { invitationSectionSchema, invitationThemeSchema, type InvitationFeature, type InvitationFont, type InvitationOpeningEffect, type InvitationSection, type InvitationTheme } from '@/types/invitation'

const localized = (ar: string, en: string) => ({ ar, en })

export interface CentralInvitationSeed {
  id: string
  slug: string
  templateId: string
  ownerCustomerId: string
  lifecycleStatus: InvitationLifecycleStatus
  templateVersion: string
  event: InvitationEvent
  theme: InvitationTheme
  sections: InvitationSection[]
  enabledFeatures: InvitationFeature[]
  media: InvitationMedia[]
  isPasswordProtected: boolean
  guestbookRequiresApproval: boolean
  allowGuestbook: boolean
  maxCompanions: number
  expiresAt?: string
  memoryMessage?: { ar: string; en: string }
  viewCount: number
}

export interface CentralGuestSeed extends InvitationGuestView {
  invitationId: string
}

const timeline = (items: Array<[string, string, string]>) => items.map(([time, titleAr, descriptionAr], index) => ({ id: `timeline-${index + 1}`, time, title: localized(titleAr, titleAr), description: localized(descriptionAr, descriptionAr) }))

function createEvent(values: {
  hosts: [string, string]
  title: [string, string]
  date: string
  time: string
  venue: [string, string]
  address: [string, string]
  mapUrl?: string
  invitation: [string, string]
  notes?: [string, string]
  timeline?: Array<[string, string, string]>
}) {
  return invitationEventSchema.parse({
    hostNames: localized(...values.hosts),
    title: localized(...values.title),
    date: values.date,
    time: values.time,
    venue: localized(...values.venue),
    address: localized(...values.address),
    mapUrl: values.mapUrl ?? '',
    invitationText: localized(...values.invitation),
    guestNotes: localized(...(values.notes ?? ['', ''])),
    timeline: timeline(values.timeline ?? []),
  })
}

function createTheme(colorId: string, fontId: InvitationFont = 'naskh', openingEffect: InvitationOpeningEffect = 'page'): InvitationTheme {
  return invitationThemeSchema.parse({ colorId, fontId, language: 'ar', openingEffect, customTexts: { openingLabel: '', rsvpLabel: '', footerNote: '' } })
}

function createSections(hidden: string[] = []): InvitationSection[] {
  return invitationSectionSchema.array().parse([
    { id: 'cover', labelKey: 'wizard.sections.cover', visible: true, order: 0 },
    { id: 'details', labelKey: 'wizard.sections.details', visible: true, order: 1 },
    { id: 'story', labelKey: 'wizard.sections.story', visible: true, order: 2 },
    { id: 'timeline', labelKey: 'wizard.sections.timeline', visible: !hidden.includes('timeline'), order: 3 },
    { id: 'gallery', labelKey: 'wizard.sections.gallery', visible: !hidden.includes('gallery'), order: 4 },
    { id: 'rsvp', labelKey: 'wizard.sections.rsvp', visible: !hidden.includes('rsvp'), order: 5 },
    { id: 'location', labelKey: 'wizard.sections.location', visible: !hidden.includes('location'), order: 6 },
    { id: 'footer', labelKey: 'wizard.sections.footer', visible: true, order: 7 },
  ])
}

const image = (id: string, url: string, ar: string, en: string): InvitationMedia => ({ id, kind: 'image', url, alt: localized(ar, en) })

export const centralInvitationSeeds: CentralInvitationSeed[] = [
  {
    id: 'invitation-01', slug: 'noor-wedding', templateId: 'template-01', ownerCustomerId: 'customer-01', lifecycleStatus: 'published', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['ليان وعمر', 'Layan & Omar'], title: ['ليلة ليان وعمر', 'Layan & Omar'], date: '2027-09-12', time: '20:00', venue: ['قاعة الزيتون', 'The Olive Hall'], address: ['دمشق، شارع أبو رمانة', 'Abu Rummaneh, Damascus'], invitation: ['يسعدنا أن نفتح معكم صفحة جديدة من حكايتنا.', 'We would love to open a new chapter of our story with you.'], notes: ['يرجى تأكيد الحضور قبل الموعد.', 'Please confirm your place before the date.'], timeline: [['20:00', 'استقبال الضيوف', 'نلتقي عند الغروب'], ['21:00', 'العشاء', 'نشارك الطاولة والحكايات'], ['22:30', 'لحظة خاصة', 'نترك للفرح مساحته']]}),
    theme: createTheme('plum', 'naskh', 'page'), sections: createSections(), enabledFeatures: ['rsvp', 'guestbook', 'countdown', 'music_player', 'event_timeline', 'location_map', 'add_to_calendar', 'personalized_links'],
    media: [image('noor-01', '/templates/noor-01.svg', 'غلاف دعوة نور', 'Noor invitation cover'), image('noor-02', '/templates/noor-02.svg', 'تفاصيل دعوة نور', 'Noor invitation detail')], isPasswordProtected: false, guestbookRequiresApproval: true, allowGuestbook: true, maxCompanions: 1, viewCount: 128,
  },
  {
    id: 'central-safha-graduation', slug: 'safha-graduation', templateId: 'template-02', ownerCustomerId: 'customer-02', lifecycleStatus: 'published', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['آدم منصور', 'Adam Mansour'], title: ['فصل جديد لآدم', 'Adam’s graduation'], date: '2027-06-28', time: '18:30', venue: ['مسرح الجامعة', 'University Theatre'], address: ['جامعة دمشق', 'Damascus University'], invitation: ['نحتفل معاً بنهاية فصل وبداية طريق جديد.', 'Join us as one chapter closes and a new path begins.'], notes: ['الدعوة شخصية.', 'This invitation is personal.'] }),
    theme: createTheme('slate', 'manrope', 'fade'), sections: createSections(['timeline', 'location']), enabledFeatures: ['rsvp', 'photo_gallery', 'countdown', 'add_to_calendar'], media: [image('safha-01', '/templates/safha-01.svg', 'غلاف دعوة صفحة', 'Safha invitation cover'), image('safha-02', '/templates/safha-02.svg', 'تفاصيل دعوة صفحة', 'Safha invitation detail')], isPasswordProtected: false, guestbookRequiresApproval: false, allowGuestbook: false, maxCompanions: 0, viewCount: 64,
  },
  {
    id: 'central-dawn-birth', slug: 'dawn-birth', templateId: 'template-12', ownerCustomerId: 'customer-03', lifecycleStatus: 'published', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['سارة وأحمد', 'Sarah & Ahmad'], title: ['ضوء أول', 'First light'], date: '2027-04-04', time: '16:00', venue: ['بيت العائلة', 'The family home'], address: ['دمشق', 'Damascus'], invitation: ['نشارككم فرحة وصول ضوء جديد إلى عائلتنا.', 'We are sharing the joy of a new light joining our family.'], notes: ['نرحب بكم في جلسة عائلية هادئة.', 'Join us for a gentle family gathering.'] }),
    theme: createTheme('terracotta', 'naskh', 'fade'), sections: createSections(['timeline', 'location']), enabledFeatures: ['rsvp', 'photo_gallery', 'music_player', 'guestbook'], media: [image('dawn-birth-01', '/templates/first-light-01.svg', 'غلاف دعوة ضوء أول', 'First light invitation cover'), image('dawn-birth-02', '/templates/first-light-02.svg', 'تفاصيل دعوة ضوء أول', 'First light invitation detail')], isPasswordProtected: false, guestbookRequiresApproval: true, allowGuestbook: true, maxCompanions: 1, viewCount: 42,
  },
  {
    id: 'central-madar-opening', slug: 'madar-opening', templateId: 'template-14', ownerCustomerId: 'customer-04', lifecycleStatus: 'published', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['مدار ستوديو', 'Madar Studio'], title: ['افتتاح مدار', 'Madar Studio opening'], date: '2027-03-20', time: '19:00', venue: ['أتولييه مدار', 'Atelier Madar'], address: ['شارع الملك فيصل', 'King Faisal Street'], invitation: ['نفتح الأبواب للمرة الأولى، ويسعدنا حضوركم.', 'Our doors open for the first time, and your presence would mean a great deal.'], notes: ['الوقوف متاح بالقرب من المكان.', 'Parking is available near the venue.'], timeline: [['19:00', 'الوصول', 'استقبال وتعريف بالمكان'], ['20:00', 'الافتتاح', 'كلمة قصيرة وجولة']]}),
    theme: createTheme('olive', 'cormorant', 'fade'), sections: createSections(['gallery']), enabledFeatures: ['rsvp', 'guestbook', 'location_map', 'event_timeline', 'add_to_calendar'], media: [image('atelier-01', '/templates/threshold-01.svg', 'غلاف دعوة أتولييه', 'Atelier invitation cover'), image('atelier-02', '/templates/threshold-02.svg', 'تفاصيل دعوة أتولييه', 'Atelier invitation detail')], isPasswordProtected: false, guestbookRequiresApproval: false, allowGuestbook: true, maxCompanions: 0, expiresAt: '2028-03-20', viewCount: 218,
  },
  {
    id: 'central-layan-scheduled', slug: 'layan-and-omar', templateId: 'template-01', ownerCustomerId: 'customer-01', lifecycleStatus: 'scheduled', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['ليان وعمر', 'Layan & Omar'], title: ['دعوة ليان وعمر', 'Layan & Omar'], date: '2026-12-22', time: '20:00', venue: ['قاعة الزيتون', 'The Olive Hall'], address: ['دمشق', 'Damascus'], invitation: ['تفتح هذه الدعوة في موعدها المحدد.', 'This invitation opens at its scheduled time.'] }),
    theme: createTheme('plum'), sections: createSections(), enabledFeatures: ['rsvp', 'countdown', 'music_player'], media: [image('scheduled-noor', '/templates/noor-01.svg', 'دعوة مجدولة', 'Scheduled invitation')], isPasswordProtected: false, guestbookRequiresApproval: true, allowGuestbook: true, maxCompanions: 1, expiresAt: '2027-01-30', viewCount: 321,
  },
  {
    id: 'central-memory-alma', slug: 'alma-memory', templateId: 'template-09', ownerCustomerId: 'customer-01', lifecycleStatus: 'memory_mode', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['ألما', 'Alma'], title: ['ذكريات ألما', 'Alma memories'], date: '2026-05-14', time: '19:30', venue: ['حديقة الورد', 'Rose Garden'], address: ['دمشق', 'Damascus'], invitation: ['شكراً لكل من شاركنا هذا الفصل.', 'Thank you to everyone who shared this chapter with us.'] }),
    theme: createTheme('champagne', 'cormorant', 'none'), sections: createSections(['rsvp', 'timeline', 'location']), enabledFeatures: ['guestbook', 'photo_gallery', 'memory_mode'], media: [image('alma-memory-01', '/templates/first-light-02.svg', 'ذكرى ألما', 'Alma memory'), image('alma-memory-02', '/templates/noor-02.svg', 'صورة من الذكريات', 'A memory image')], isPasswordProtected: false, guestbookRequiresApproval: true, allowGuestbook: true, maxCompanions: 0, memoryMessage: localized('بقيت ضحكاتكم في صفحاتنا، شكراً لأنكم كنتم جزءاً من الحكاية.', 'Your laughter stayed in our pages. Thank you for being part of the story.'), viewCount: 94,
  },
  {
    id: 'central-forum-draft', slug: 'madar-forum', templateId: 'template-15', ownerCustomerId: 'customer-04', lifecycleStatus: 'draft', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['مدار ستوديو', 'Madar Studio'], title: ['منتدى مدار', 'Madar Forum'], date: '2027-01-08', time: '09:00', venue: ['منتدى دمشق', 'Damascus Forum'], address: ['دمشق', 'Damascus'], invitation: ['تفاصيل المنتدى قيد الإعداد.', 'Forum details are being prepared.'] }),
    theme: createTheme('slate', 'manrope', 'none'), sections: createSections(), enabledFeatures: ['rsvp', 'event_timeline', 'location_map'], media: [image('forum-draft', '/templates/common-ground-01.svg', 'مسودة منتدى', 'Forum draft')], isPasswordProtected: false, guestbookRequiresApproval: false, allowGuestbook: false, maxCompanions: 0, viewCount: 0,
  },
  {
    id: 'central-suspended', slug: 'suspended-demo', templateId: 'template-13', ownerCustomerId: 'customer-03', lifecycleStatus: 'suspended', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['رِواية', 'Riwaya'], title: ['دعوة متوقفة', 'Suspended invitation'], date: '2027-01-01', time: '18:00', venue: ['مكان خاص', 'Private venue'], address: ['دمشق', 'Damascus'], invitation: ['هذه دعوة اختبارية للحالة المتوقفة.', 'A test invitation for the suspended state.'] }),
    theme: createTheme('plum', 'naskh', 'none'), sections: createSections(), enabledFeatures: ['rsvp'], media: [image('suspended-demo', '/templates/afterglow-01.svg', 'دعوة متوقفة', 'Suspended invitation')], isPasswordProtected: false, guestbookRequiresApproval: false, allowGuestbook: false, maxCompanions: 0, viewCount: 0,
  },
  {
    id: 'central-expired', slug: 'expired-demo', templateId: 'template-09', ownerCustomerId: 'customer-03', lifecycleStatus: 'expired', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['رِواية', 'Riwaya'], title: ['دعوة منتهية', 'Expired invitation'], date: '2026-01-01', time: '18:00', venue: ['مكان سابق', 'Past venue'], address: ['دمشق', 'Damascus'], invitation: ['هذه دعوة اختبارية للحالة المنتهية.', 'A test invitation for the expired state.'] }),
    theme: createTheme('champagne', 'cormorant', 'none'), sections: createSections(), enabledFeatures: ['guestbook'], media: [image('expired-demo', '/templates/noor-02.svg', 'دعوة منتهية', 'Expired invitation')], isPasswordProtected: false, guestbookRequiresApproval: false, allowGuestbook: true, maxCompanions: 0, viewCount: 0,
  },
  {
    id: 'central-archived', slug: 'archived-demo', templateId: 'template-11', ownerCustomerId: 'customer-03', lifecycleStatus: 'archived', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['رِواية', 'Riwaya'], title: ['دعوة مؤرشفة', 'Archived invitation'], date: '2026-02-01', time: '18:00', venue: ['أرشيف رِواية', 'Riwaya archive'], address: ['دمشق', 'Damascus'], invitation: ['هذه دعوة اختبارية للحالة المؤرشفة.', 'A test invitation for the archived state.'] }),
    theme: createTheme('slate', 'manrope', 'none'), sections: createSections(), enabledFeatures: [], media: [image('archived-demo', '/templates/common-ground-01.svg', 'دعوة مؤرشفة', 'Archived invitation')], isPasswordProtected: false, guestbookRequiresApproval: false, allowGuestbook: false, maxCompanions: 0, viewCount: 0,
  },
  {
    id: 'central-protected', slug: 'protected-demo', templateId: 'template-10', ownerCustomerId: 'customer-03', lifecycleStatus: 'published', templateVersion: '1.0.0',
    event: createEvent({ hosts: ['رِواية', 'Riwaya'], title: ['دعوة محمية', 'Protected invitation'], date: '2027-02-01', time: '18:00', venue: ['مكان خاص', 'Private venue'], address: ['دمشق', 'Damascus'], invitation: ['هذه دعوة اختبارية محمية بكلمة مرور.', 'A test password-protected invitation.'] }),
    theme: createTheme('plum', 'naskh', 'none'), sections: createSections(), enabledFeatures: ['rsvp', 'password_protection'], media: [image('protected-demo', '/templates/noor-01.svg', 'دعوة محمية', 'Protected invitation')], isPasswordProtected: true, guestbookRequiresApproval: false, allowGuestbook: false, maxCompanions: 0, viewCount: 0,
  },
]

export const centralGuestSeeds: CentralGuestSeed[] = [
  { id: 'central-guest-noor', invitationId: 'invitation-01', name: 'Nour Haddad', email: 'nour@example.com', phone: '+963 944 200 101', response: 'attending', plusOneAllowed: 1, companionNames: [], personalToken: 'rwy_demo_nour_7k3m9x2p', message: 'Looking forward to the evening.', checkedIn: false },
  { id: 'central-guest-omar', invitationId: 'invitation-01', name: 'Omar Saad', email: 'omar@example.com', phone: '+963 944 200 102', response: 'pending', plusOneAllowed: 0, companionNames: [], personalToken: 'rwy_demo_omar_9p4v2s8q', message: '', checkedIn: false },
  { id: 'central-guest-hiba', invitationId: 'central-madar-opening', name: 'Hiba Studio', email: 'hiba@example.com', phone: '', response: 'attending', plusOneAllowed: 0, companionNames: [], personalToken: 'rwy_demo_hiba_5n8d3k1m', message: 'Congratulations!', checkedIn: false },
]

export const centralGuestbookSeeds: InvitationGuestbookMessage[] = invitationGuestbookMessageSchema.array().parse([
  { id: 'central-message-01', invitationId: 'invitation-01', guestId: 'central-guest-noor', guestName: 'Nour Haddad', message: 'May your next chapter be full of light and laughter.', isPrivate: false, isVisible: true, isApproved: true, createdAt: '2027-08-20T18:10:00Z' },
  { id: 'central-message-02', invitationId: 'invitation-01', guestId: 'central-guest-omar', guestName: 'Omar Saad', message: 'A beautiful beginning for two wonderful people.', isPrivate: false, isVisible: true, isApproved: true, createdAt: '2027-08-19T15:40:00Z' },
  { id: 'central-message-03', invitationId: 'central-madar-opening', guestName: 'Fadi Khoury', message: 'Wishing you a bright and generous opening.', isPrivate: false, isVisible: true, isApproved: true, createdAt: '2027-03-18T11:25:00Z' },
  { id: 'central-message-04', invitationId: 'central-memory-alma', guestName: 'Hiba Studio', message: 'A memory we will keep close.', isPrivate: false, isVisible: true, isApproved: true, createdAt: '2026-05-15T11:25:00Z' },
])
