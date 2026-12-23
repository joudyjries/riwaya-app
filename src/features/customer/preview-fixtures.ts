import type { MockChanges, MockDatabase, UnifiedInvitation } from '../invitations/mock/domain'

export const previewCustomerId = 'customer-dev-preview-v1'
export const previewInvitationIds = ['dev-preview-wedding-v1', 'dev-preview-graduation-v1'] as const
const text = (ar: string, en: string) => ({ ar, en })
const firstNames = ['أحمد', 'نور', 'ريم', 'محمد', 'سارة', 'جاد', 'هبة', 'كريم', 'لمى', 'يوسف', 'دانة', 'رنا', 'عمر', 'ليلى', 'باسل', 'مريم', 'سامر', 'حنين', 'رامي', 'يارا']
const surnames = ['الخالد', 'حداد', 'منصور', 'السعد', 'حسن', 'الحلبي', 'النجار', 'حمود']
const weddingWishes = [
  'ألف مبارك يا أحلى عروسين، الله يجعل أيامكما مليئة بالمودة والرحمة.',
  'فرحتنا بكما لا توصف، نتمنى لكما بيتاً دافئاً وعُمراً من المحبة.',
  'بارك الله لكما وبارك عليكما وجمع بينكما في خير.',
  'من القلب، نبارك لكما بداية هذه الحكاية الجميلة. دامت أفراحكما.',
  'اللهم اجعل هذا الزواج بداية خير وسعادة وطمأنينة لكما ولأهلكما.',
  'يا رب تبقى ضحكتكما حاضرة في كل يوم، وتكبر محبتكما مع السنين.',
  'سررنا بالدعوة الجميلة، ونتطلع لأن نشارككما أجمل لحظات الفرح.',
  'أجمل التهاني للعروسين، عسى أن تكون حياتكما مليئة بالنجاح والتفاهم.',
  'ليان وعمر، تستحقان كل هذا الفرح. نتمنى لكما سنوات هادئة ومضيئة.',
  'صديقتي الغالية، فرحك فرحنا. أتمنى أن تجدي في بيتك الجديد كل ما تحبين.',
  'أخي العزيز، نبارك لك هذه الخطوة ونسأل الله أن يرزقكما السكينة.',
  'شكراً لأنكما جعلتمانا جزءاً من فرحتكما، ستكون ليلة لا تنسى.',
  'على المحبة بدأت الحكاية، وبالمحبة تكملان الطريق. ألف مبارك.',
  'مبارك للعائلتين هذا النسب الجميل، أدام الله اجتماعاتكما على الخير.',
  'نتمنى أن يكون القادم أجمل من كل الأمنيات، وأن تمتلئ أيامكما بالبشائر.',
  'عقبال أن نحتفل معكما بسنوات طويلة من الذكريات الحلوة والنجاحات.',
  'الحب يكبر بالاهتمام والرحمة، نتمنى لكما منهما نصيباً لا ينتهي.',
  'نشارككما فرحتكما من بعيد، وقلوبنا معكما في هذا اليوم المميز.',
  'ألف مبروك، كل تفاصيل الدعوة تشبه ذوقكما الجميل. سعداء جداً بكما.',
  'يا رب يكون بيتكما مكاناً للضحكة والراحة واللمة الطيبة دائماً.',
  'إلى ليان وعمر، أتمنى لكما صداقة لا تتعب ومحبة لا تغيب.',
  'حان يومكما المنتظر، نسأل الله أن يتمم عليكما الفرح والبركة.',
  'كبرنا ونحن نحلم بهذا اليوم، وما أجمل أن نراكما بهذه السعادة.',
  'بكل الود، نرسل أجمل التبريكات ونتمنى لكما رحلة عمر رائعة.',
  'عسى كل سنة تجمعكما على مزيد من التفاهم والأمل والمحبة.',
  'فرحة العائلة اليوم كبيرة، الحمد لله الذي جمعنا على هذه المناسبة.',
  'مبارك للعروس الجميلة وللعريس الغالي، نتمنى لكما حياة كريمة وسعيدة.',
  'أحلى بداية لأجمل حكاية، ننتظر رؤيتكما ومشاركتكما هذه الليلة.',
  'أتمنى أن تكونا دائماً سنداً لبعضكما، وأن تجدا الفرح في أبسط التفاصيل.',
  'من القلب للقلب، ألف مبارك. أدام الله عليكما نعمة القرب والرضا.',
  'نسأل الله أن يملأ طريقكما بالخير وأن يبارك خطواتكما القادمة.',
  'كل التهاني لا تكفي لوصف سعادتنا. نحبكما وندعو لكما بكل جميل.',
  'مبارك هذا اليوم الجميل، شكراً للدعوة وكرم مشاركتنا فرحتكما.',
  'أتمنى أن تبقى صورة هذا اليوم حاضرة في قلبيكما كلما احتجتما للفرح.',
  'نرسل لكما باقة محبة وأمنيات صادقة ببيت عامر بالخير.',
  'بداية سعيدة يا أحباب، وعقبال أن نلتقي دائماً على أجمل المناسبات.',
]
const graduationWishes = [
  'ألف مبارك التخرج يا آدم، تعب السنين أثمر نجاحاً يليق بك.',
  'فخورون بك وبإصرارك، نتمنى لك مستقبلاً واسعاً ومليئاً بالفرص.',
  'الحمد لله على تمام هذه المرحلة، وعقبال أعلى المراتب العلمية.',
  'تستحق هذا الفرح بعد كل الاجتهاد، مبارك لك ولعائلتك الغالية.',
  'خطوة جميلة في طريق طويل من النجاحات، ثق بنفسك وواصل التقدم.',
  'من قاعات الدراسة إلى أبواب المستقبل، نتمنى لك كل التوفيق.',
  'مبارك النجاح، كم كان جميلاً أن نرافق أحلامك حتى وصلت إلى هذا اليوم.',
  'شكراً للدعوة، سنكون سعداء بمشاركتك فرحة التخرج والإنجاز.',
  'أحسنت يا بطل، أتمنى أن تجد عملاً تحبه وتبدع فيه.',
  'رفيق الدراسة الغالي، كانت رحلة لا تنسى. عقبال أن نحتفل بنجاحات أكبر.',
  'إلى خريجنا العزيز، لا تتوقف عن التعلم وعن ملاحقة شغفك.',
  'هذا النجاح فرحة لكل من يحبك، أدام الله عليك نعمة العلم والعمل.',
  'مبارك لعائلتك هذا الفخر، ولتكن شهادتك بداية لكل خير.',
  'نهنئك على هذه الخطوة المميزة، ونتمنى أن تحمل لك الأيام بشائر أجمل.',
  'بالعزيمة والصبر وصلت، نتمنى لك التوفيق في المرحلة القادمة.',
  'فرحتنا اليوم لا تقل عن فرحتك. ألف مبارك يا آدم.',
  'عقبال الدراسات العليا وتحقيق كل ما رسمته في خيالك.',
  'لم تضع ساعات السهر سدى، ها أنت تحتفل بالنتيجة التي تستحقها.',
  'من القلب، مبارك تخرجك. أتمنى أن تظل متواضعاً وطموحاً كما عرفناك.',
  'فصل ينتهي وفصل أجمل يبدأ، اكتب فيه ما يليق بأحلامك.',
  'مبارك يا صديق، نسأل الله أن ينفع بعلمك ويبارك في وقتك.',
  'نشاركك اليوم فرح الإنجاز، وننتظر أخبارك الطيبة دائماً.',
  'لكل مجتهد نصيب، ونصيبك اليوم فخر ومحبة من الجميع.',
  'نتمنى أن تفتح لك هذه الشهادة أبواباً كثيرة نحو مستقبل جميل.',
  'يوم فرح يستحق الاحتفال، ألف مبارك لأجمل خريج.',
  'لقد ألهمتنا مثابرتك، نتمنى أن تبقى شجاعاً أمام كل تحد جديد.',
  'مبارك هذا الإنجاز الرائع، سرت في الطريق حتى وصلت بجدارة.',
  'تعلمنا منك أن الإصرار يصنع فرقاً، شكراً لأنك منحتنا سبباً للفخر.',
  'عسى أن تكون حياتك القادمة مليئة بالتجارب المفيدة والناس الطيبين.',
  'أرسل لك أصدق التهاني، وأتمنى أن تصنع أثراً جميلاً أينما ذهبت.',
  'أتذكر أول يوم لك في الجامعة، واليوم نحتفل بك خريجاً. يا لها من فرحة.',
  'مبارك لك ولمن ساندك في هذه الرحلة، أدام الله أفراحكم.',
  'تستحق استراحة سعيدة واحتفالاً يليق بكل ما قدمته. ألف مبارك.',
  'خطواتك ثابتة وأحلامك جميلة، سر نحوها ونحن ندعو لك.',
  'ألف تهنئة بالنجاح والتفوق، نتمنى أن نسمع دائماً أجمل أخبارك.',
  'اليوم شهادة وغداً إنجازات جديدة بإذن الله. كل التوفيق لك يا آدم.',
]

/** Pure, additive browser fixtures. No authenticated user IDs, D1 records or API calls. */
export function createCustomerPreviewChanges(database: MockDatabase, now = new Date()): Required<MockChanges> {
  const changes: Required<MockChanges> = { customers: {}, invitations: {}, guests: {}, rsvps: {}, messages: {}, analytics: {}, notifications: {}, activities: {}, checkins: {}, requests: {}, preferences: {} }
  const at = now.toISOString(), day = 86400000
  if (!database.customers[previewCustomerId]) changes.customers[previewCustomerId] = { customerId: previewCustomerId, name: text('ليان', 'Layan'), email: 'layan@fictional-preview.test', phone: '+963 000 000 000', language: 'ar', notifications: { rsvpUpdates: true, orderUpdates: true, paymentUpdates: true, hostingReminders: true } }
  for (const [eventIndex, id] of previewInvitationIds.entries()) {
    if (database.invitations[id]) {
      if (database.invitations[id].ownerCustomerId !== previewCustomerId) throw new Error('Preview namespace conflict. Existing records were preserved.')
      continue
    }
    const wedding = eventIndex === 0, source = structuredClone(database.invitations[wedding ? 'invitation-01' : 'central-safha-graduation'])
    if (!source) throw new Error('The existing sample invitation templates are unavailable.')
    const ago = (hours: number) => new Date(now.getTime() - hours * 3600000 - 60000).toISOString()
    const event = { ...source.event, title: wedding ? text('زفاف ليان وعمر', 'Layan & Omar’s Wedding') : text('حفل تخرّج آدم', 'Adam’s Graduation'), date: new Date(now.getTime() + (wedding ? 24 : 35) * day).toISOString().slice(0, 10), time: wedding ? '19:30' : '18:30', venue: wedding ? text('قاعة الياسمين', 'Jasmine Hall') : text('مسرح الجامعة', 'University Theatre'), address: text('دمشق، أبو رمانة، المدخل الرئيسي — مكان افتراضي للمعاينة', 'Fictional preview venue, main entrance, Abu Rummaneh, Damascus'), mapUrl: 'https://www.openstreetmap.org/?mlat=33.5153&mlon=36.2765#map=17/33.5153/36.2765', guestNotes: text('يسعدنا حضوركم. يرجى تأكيد الحضور قبل الموعد.', 'We would love to see you. Please RSVP before the event.'), timeline: [{ id: `${id}-welcome`, time: wedding ? '19:30' : '18:30', title: text('استقبال الضيوف', 'Guest reception'), description: text('نلتقي على المحبة', 'A warm welcome') }, { id: `${id}-ceremony`, time: wedding ? '20:30' : '19:30', title: text(wedding ? 'بداية الاحتفال' : 'تكريم الخريجين', wedding ? 'The celebration' : 'Graduation ceremony'), description: text('لحظات نحتفظ بها', 'A moment to remember') }, { id: `${id}-dinner`, time: '21:30', title: text('الضيافة', 'Reception'), description: text('ختام جميل مع الأحبة', 'Celebrate with friends and family') }] }
    const invitation: UnifiedInvitation = { ...source, id, slug: id, aliases: [], ownerCustomerId: previewCustomerId, event, lifecycleStatus: 'published', expiresAt: new Date(now.getTime() + 120 * day).toISOString(), maxCompanions: 3, allowGuestbook: true, guestbookRequiresApproval: true, createdAt: ago(30 * 24), updatedAt: at, publishedAt: ago(30 * 24), viewCount: 0, enabledFeatures: [...new Set([...source.enabledFeatures, 'rsvp', 'guestbook', 'personalized_links', 'countdown', 'event_timeline', 'location_map', 'add_to_calendar'] as const)], sections: source.sections.map(section => ({ ...section, visible: true })), dashboard: { ...source.dashboard, id, slug: id, customerId: previewCustomerId, category: wedding ? 'wedding' : 'graduation', coverId: wedding ? 'design-22' : 'design-36', hasGuestList: true } }
    changes.invitations[id] = invitation
    changes.preferences[id] = { id, customerId: previewCustomerId, invitationId: id, capacity: wedding ? 180 : 140, seatsPerTable: 10, reserve: 10, updatedAt: at }
    const confirmed = wedding ? 90 : 75, declined = wedding ? 20 : 25, maybe = wedding ? 15 : 20
    const wishes = wedding ? weddingWishes : graduationWishes
    for (let index = 0; index < 150; index++) {
      const guestId = `${id}-guest-${index + 1}`, name = `${firstNames[index % firstNames.length]} ${surnames[Math.floor(index / firstNames.length)]}`, responseAt = ago(index + eventIndex * 3)
      const response = index < confirmed ? 'attending' : index < confirmed + declined ? 'declined' : index < confirmed + declined + maybe ? 'maybe' : 'pending'
      const companions = response === 'attending' && index % 2 === 0 ? [{ id: `${guestId}-companion`, name: `${firstNames[(index + 7) % firstNames.length]} ${surnames[Math.floor(index / firstNames.length)]}`, confirmed: true }] : []
      changes.guests[guestId] = { id: guestId, invitationId: id, name, nameEn: `Guest ${index + 1}`, email: `guest-${eventIndex}-${index + 1}@fictional-preview.test`, phone: '', message: index % 17 === 0 ? 'شكراً للدعوة، نتطلع لمشاركتكم هذه المناسبة الجميلة.' : '', group: index % 3 === 0 ? 'family' : 'friends', checkedIn: false, createdAt: ago(20 * 24), updatedAt: responseAt, registered: true, internalNote: '', plusOneAllowed: 3, linkType: 'personal', personalToken: `rwy_dev_preview_${eventIndex}_${index + 1}` }
      if (response !== 'pending') {
        const rsvpId = `rsvp-${guestId}`
        changes.rsvps[rsvpId] = { id: rsvpId, invitationId: id, guestId, response, companions, at: responseAt, createdAt: responseAt, updatedAt: responseAt }
        changes.activities[rsvpId] = { id: rsvpId, invitationId: id, guestId, response, kind: response, guestName: name, companions: companions.length, at: responseAt }
        const analyticsId = `${rsvpId}-submitted`
        changes.analytics[analyticsId] = { id: analyticsId, invitationId: id, type: 'rsvp_submitted', visitorId: `visitor-${eventIndex}-${index}`, createdAt: responseAt }
      }
      if (index < wishes.length) {
        const messageId = `${id}-message-${index + 1}`, isPrivate = index % 6 === 0, createdAt = ago(index / 2), isRead = index >= 12
        changes.messages[messageId] = { id: messageId, invitationId: id, guestId, guestName: name, message: wishes[index], isPrivate, isRead, readAt: isRead ? at : null, isFavorite: index % 4 === 0, isVisible: !isPrivate && index % 7 !== 0, isApproved: !isPrivate && index % 7 !== 0, isArchived: false, source: index % 2 ? 'guestbook' : 'rsvp', createdAt, updatedAt: createdAt }
        changes.activities[messageId] = { id: messageId, invitationId: id, guestId, messageId, kind: 'message', guestName: name, companions: 0, at: createdAt }
        const notificationId = `${messageId}-notification`
        changes.notifications[notificationId] = { id: notificationId, customerId: previewCustomerId, invitationId: id, entityId: messageId, kind: isPrivate ? 'private_message' : 'congratulations', type: 'invitation', title: isPrivate ? text('رسالة خاصة جديدة', 'New private message') : text('وصلت تهنئة جديدة', 'A new congratulations message'), description: text(`${name} أرسل كلمة جميلة لمناسبتك.`, `${name} sent a message for your occasion.`), href: `/dashboard/invitations/${id}/guestbook?message=${messageId}`, isRead, readAt: isRead ? at : null, createdAt, updatedAt: createdAt }
      }
      if (index < 12) {
        const notificationId = `${guestId}-notification`
        changes.notifications[notificationId] = { id: notificationId, customerId: previewCustomerId, invitationId: id, entityId: guestId, kind: 'rsvp_new', type: 'rsvp', title: text('تأكيد حضور جديد', 'New attendance confirmation'), description: text(`${name} أكّد حضوره${companions.length ? ' برفقة مرافق' : ''}.`, `${name} confirmed attendance.`), href: `/dashboard/invitations/${id}/rsvp?guest=${guestId}`, isRead: index >= 5, readAt: index >= 5 ? at : null, createdAt: responseAt, updatedAt: responseAt }
      }
    }
    for (let daysAgo = 0; daysAgo < 30; daysAgo++) {
      const count = 12 + (daysAgo * 7 + eventIndex * 11) % 35
      for (let index = 0; index < count; index++) {
        const analyticsId = `${id}-view-${daysAgo}-${index}`
        changes.analytics[analyticsId] = { id: analyticsId, invitationId: id, type: 'invitation_viewed', visitorId: `visitor-${eventIndex}-${(daysAgo * 13 + index) % 193}`, createdAt: new Date(now.getTime() - daysAgo * day - (index + 1) * 60000).toISOString() }
      }
      for (const type of ['invitation_opened', 'map_clicked', 'calendar_clicked', 'share_clicked', 'link_copied', 'guestbook_submitted'] as const) {
        const analyticsId = `${id}-${type}-${daysAgo}`
        changes.analytics[analyticsId] = { id: analyticsId, invitationId: id, type, visitorId: `visitor-${eventIndex}-${daysAgo}`, createdAt: new Date(now.getTime() - daysAgo * day - 60000).toISOString() }
      }
    }
  }
  return changes
}
