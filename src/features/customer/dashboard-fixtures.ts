import type { CustomerEvent, DashboardFixtures, DashboardGuest, DashboardInteraction, DashboardRsvp, GuestMessage } from './dashboard-types'

const text = (ar: string, en: string) => ({ ar, en })

/** Fixed arithmetic, relative dates, no render-time randomness or production records. */
export function createDashboardFixtures(now = new Date()): DashboardFixtures {
  const anchor = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 10)
  const at = (days: number, minutes = 0) => new Date(anchor + days * 86400000 + minutes * 60000).toISOString()
  const recent = (days: number, minutes = 0) => new Date(Math.floor(now.getTime() / 60000) * 60000 + days * 86400000 + minutes * 60000).toISOString()
  const date = (days: number) => at(days).slice(0, 10)
  const preferences = { orderUpdates: true, rsvpUpdates: true, paymentUpdates: true, hostingReminders: true }
  const customers = [
    { customerId: 'customer-01', name: text('ليان العبدالله', 'Layan Alabdullah'), email: 'layan@example.com', phone: '+963944100201', language: 'ar' as const, notifications: { ...preferences } },
    { customerId: 'customer-02', name: text('آدم منصور', 'Adam Mansour'), email: 'adam@example.com', phone: '+963944100202', language: 'ar' as const, notifications: { ...preferences } },
    { customerId: 'customer-empty', name: text('نور', 'Nour'), email: 'nour@example.com', phone: '+963944100203', language: 'ar' as const, notifications: { ...preferences } },
  ]
  const event = (title: [string, string], hosts: [string, string], days: number, venue: [string, string], withSchedule = true) => ({
    title: text(...title), hostNames: text(...hosts), date: date(days), time: '19:30', venue: text(...venue),
    address: text('دمشق، أبو رمانة، شارع الجلاء، المدخل الرئيسي', 'Main entrance, Al Jalaa Street, Abu Rummaneh, Damascus'),
    mapUrl: 'https://www.openstreetmap.org/?mlat=33.5153&mlon=36.2765#map=17/33.5153/36.2765',
    invitationText: text('للفرح معنى أجمل حين نتشاركه مع من نحب. يسعدنا أن تكونوا جزءاً من هذا الفصل من حكايتنا.', 'Joy feels more beautiful when shared with those we love. Join us for a special chapter of our story.'),
    guestNotes: text('نتطلع للقائكم. يُرجى تأكيد الحضور قبل الموعد.', 'We look forward to seeing you. Please RSVP before the event.'),
    timeline: withSchedule ? [
      { id: 'welcome', time: '19:30', title: text('استقبال الأحبّة', 'A warm welcome'), description: text('أولى لحظات الحكاية', 'Our story begins') },
      { id: 'celebrate', time: '20:30', title: text('بداية الاحتفال', 'The celebration'), description: text('لنصنع ذكرى جميلة معاً', 'A moment to remember together') },
      { id: 'dinner', time: '21:30', title: text('العشاء', 'Dinner'), description: text('طاولة تجمعنا على المحبة', 'Good company, beautiful memories') },
    ] : [],
  })
  const invitations: CustomerEvent[] = [
    { id: 'invitation-01', customerId: 'customer-01', slug: 'noor-wedding', templateId: 'template-01', category: 'wedding', coverId: 'design-22', status: 'published', event: event(['زفاف ليان وعمر', 'Layan & Omar’s wedding'], ['ليان وعمر', 'Layan & Omar'], 24, ['قاعة الزيتون', 'The Olive Hall']), names: [{ role: 'groom', name: text('عمر السعد', 'Omar Alsaad') }, { role: 'bride', name: text('ليان العبدالله', 'Layan Alabdullah') }], hasGuestList: true },
    { id: 'central-layan-scheduled', customerId: 'customer-01', slug: 'layan-and-omar', templateId: 'template-01', category: 'engagement', coverId: 'design-14', status: 'scheduled', event: event(['وعد ليان وعمر', 'Layan & Omar’s promise'], ['ليان وعمر', 'Layan & Omar'], 46, ['حديقة الياسمين', 'Jasmine Garden'], false), names: [{ role: 'groom', name: text('عمر السعد', 'Omar Alsaad') }, { role: 'bride', name: text('ليان العبدالله', 'Layan Alabdullah') }], hasGuestList: true },
    { id: 'customer-birthday-empty', customerId: 'customer-01', templateId: 'template-09', category: 'birthday', coverId: 'design-29', status: 'draft', event: event(['عيد ميلاد تالا', 'Tala’s birthday'], ['تالا', 'Tala'], 12, ['بيت العائلة', 'The family home'], false), names: [{ role: 'celebrant', name: text('تالا', 'Tala') }], hasGuestList: false },
    { id: 'central-memory-alma', customerId: 'customer-01', slug: 'alma-memory', templateId: 'template-09', category: 'birthday', status: 'memory_mode', event: event(['ميلاد ألما الأول', 'Alma’s first birthday'], ['ألما', 'Alma'], -18, ['بيت العائلة', 'The family home'], false), names: [{ role: 'celebrant', name: text('ألما', 'Alma') }], hasGuestList: true },
    { id: 'central-safha-graduation', customerId: 'customer-02', slug: 'safha-graduation', templateId: 'template-02', category: 'graduation', coverId: 'design-35', status: 'published', event: event(['فصل جديد لآدم', 'Adam’s graduation'], ['آدم منصور', 'Adam Mansour'], 35, ['مسرح الجامعة', 'University Theatre'], false), names: [{ role: 'graduate', name: text('آدم منصور', 'Adam Mansour') }], hasGuestList: false },
  ]
  const firstNames = ['أحمد', 'نور', 'ريم', 'محمد', 'سارة', 'جاد', 'هبة', 'كريم', 'لمى', 'يوسف', 'دانة', 'رنا']
  const firstEn = ['Ahmad', 'Nour', 'Reem', 'Mohammad', 'Sara', 'Jad', 'Hiba', 'Kareem', 'Lama', 'Yousef', 'Dana', 'Rana']
  const lastNames = ['الخالد', 'حداد', 'منصور', 'السعد', 'حسن', 'الحلبي']
  const lastEn = ['Alkhaled', 'Haddad', 'Mansour', 'Alsaad', 'Hassan', 'Alhalabi']
  const guests: DashboardGuest[] = []
  const rsvps: DashboardRsvp[] = []
  const messages: GuestMessage[] = []
  const interactions: DashboardInteraction[] = []
  for (const [eventIndex, invitation] of invitations.entries()) {
    const empty = ['draft', 'scheduled'].includes(invitation.status)
    const count = empty ? 0 : invitation.category === 'wedding' ? 72 : invitation.category === 'graduation' ? 19 : 12
    for (let index = 0; index < count; index++) {
      const id = `${invitation.id}-guest-${index}`
      const name = index === 11 ? 'رنا عبد الرحمن محمد العبدالله وأفراد العائلة' : `${firstNames[index % 12]} ${lastNames[Math.floor(index / 12) % 6]}`
      const nameEn = index === 11 ? 'Rana Abdulrahman Mohammad Alabdullah and family' : `${firstEn[index % 12]} ${lastEn[Math.floor(index / 12) % 6]}`
      const response = index % 12 < 7 ? 'attending' : index % 12 === 7 ? 'declined' : index % 12 === 8 ? 'maybe' : invitation.hasGuestList ? 'pending' : 'attending'
      const guest: DashboardGuest = { id, invitationId: invitation.id, name, nameEn, email: `guest${eventIndex}-${index}@example.com`, phone: `+96394410${String(index).padStart(4, '0')}`, message: index % 13 === 0 ? 'شكراً للدعوة الجميلة، يسعدنا أن نشارككم هذه اللحظة.' : '', group: index % 2 ? 'friends' : 'family', checkedIn: invitation.status === 'memory_mode' && response === 'attending', createdAt: at(-14) }
      guests.push(guest)
      if (response !== 'pending') {
        const companions = Array.from({ length: index % 3 }, (_, companion) => ({ id: `${id}-companion-${companion}`, name: `${firstNames[(index + companion + 2) % 12]}`, confirmed: companion !== 1 || index % 2 === 0 }))
        rsvps.push({ id: `${id}-response`, guestId: id, invitationId: invitation.id, response, companions, at: recent(-Math.floor(index / 6), -15 - index) })
        if (index === 0) rsvps.push({ id: `${id}-previous-response`, guestId: id, invitationId: invitation.id, response: 'maybe', companions: [], at: recent(-3, -120) })
      }
      if (index < (invitation.category === 'wedding' ? 7 : 3)) messages.push({ id: `${invitation.id}-message-${index}`, invitationId: invitation.id, guestName: name, guestNameEn: nameEn, message: index === 0 ? 'الله يجعل أيّامكن كلّها فرح، ويكتبلكن حكاية حلوة ما إلها نهاية.' : index === 2 ? 'لكل بداية جمالها، ولكل حكاية أناس يجعلونها أجمل. أتمنى أن تبقى هذه الذكرى مضيئة في قلوبكم، وأن تحمل الأيام القادمة فرحاً وطمأنينة ونجاحات صغيرة وكبيرة تشاركونها مع من تحبون.' : 'من القلب، ألف مبارك. فرحتنا بكم كبيرة، وعقبال أجمل الفصول.', messageEn: index === 0 ? 'May every day bring you joy, and may your beautiful story never end.' : 'From the heart, congratulations. Here’s to a beautiful chapter and many happy memories together.', isVisible: index !== 2, isPrivate: index === 2, isRead: index > 1, isFavorite: index === 0, isArchived: false, createdAt: recent(-Math.floor(index / 3), -7 - index * 36) })
    }
    if (!empty) for (let day = 0; day < 14; day++) {
      const views = [12, 18, 15, 24, 21, 28, 19, 34, 30, 43, 36, 48, 41, 57][day] - eventIndex * 2
      for (let index = 0; index < Math.max(views, 0); index++) interactions.push({ id: `${invitation.id}-view-${day}-${index}`, invitationId: invitation.id, kind: 'view', visitorId: `visitor-${(day * 13 + index) % (171 - eventIndex * 20)}`, at: at(day - 13, -600 + ((index * 47) % 1250)) })
      for (const [kindIndex, kind] of (['map', 'share', 'calendar'] as const).entries()) for (let index = 0; index < (day + kindIndex) % 4; index++) interactions.push({ id: `${invitation.id}-${kind}-${day}-${index}`, invitationId: invitation.id, kind, visitorId: `visitor-${day * 2 + index}`, at: at(day - 13, index * 23) })
    }
  }
  return { customers, invitations, guests, rsvps, messages, interactions, notifications: invitations.filter((invitation) => !['draft', 'scheduled'].includes(invitation.status)).map((invitation, index) => ({ id: `dashboard-notification-${invitation.id}`, customerId: invitation.customerId, invitationId: invitation.id, type: 'rsvp', title: text('لحظة جميلة جديدة', 'A lovely new moment'), description: text('وصلت ردود وكلمات جديدة إلى مناسبتك.', 'New responses and kind words have arrived.'), href: `/dashboard/invitations/${invitation.id}/rsvp`, isRead: index > 0, createdAt: recent(0, -20 - index * 60) })) }
}

export const dashboardFixtures = createDashboardFixtures()
