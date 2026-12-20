import { customerGuestbookMessageSchema, customerNotificationSchema, customerProfileSchema, customerSupportRequestSchema, type CustomerGuestbookMessage, type CustomerNotification, type CustomerProfile, type CustomerSupportRequest } from '@/types/customer'

const localized = (ar: string, en: string) => ({ ar, en })

export const customerId = 'customer-01'

export const initialCustomerProfile: CustomerProfile = customerProfileSchema.parse({
  customerId,
  name: localized('ليان العبدالله', 'Layan Alabdullah'),
  email: 'layan@example.com',
  phone: '+963 944 100 201',
  language: 'ar',
  notifications: { orderUpdates: true, rsvpUpdates: true, paymentUpdates: true, hostingReminders: true },
})

export const customerGuestbook: CustomerGuestbookMessage[] = customerGuestbookMessageSchema.array().parse([
  { id: 'guestbook-01', invitationId: 'invitation-01', guestName: 'Nour Haddad', message: 'May your next chapter be full of light and laughter.', isVisible: true, isFavorite: true, isArchived: false, createdAt: '2026-12-18T18:10:00Z' },
  { id: 'guestbook-02', invitationId: 'invitation-01', guestName: 'Omar Saad', message: 'A beautiful beginning for two wonderful people.', isVisible: true, isFavorite: false, isArchived: false, createdAt: '2026-12-18T15:40:00Z' },
  { id: 'guestbook-03', invitationId: 'invitation-01', guestName: 'Hiba Studio', message: 'Wishing you a gentle, joyful evening.', isVisible: false, isFavorite: false, isArchived: false, createdAt: '2026-12-17T11:25:00Z' },
])

export const customerNotifications: CustomerNotification[] = customerNotificationSchema.array().parse([
  { id: 'customer-notification-01', customerId, type: 'order', title: localized('تحديث على الطلب', 'Order update'), description: localized('أصبحت الدعوة بانتظار اعتمادك.', 'Your invitation is waiting for approval.'), href: '/dashboard/orders/order-1001', isRead: false, createdAt: '2026-12-19T08:30:00Z' },
  { id: 'customer-notification-02', customerId, type: 'rsvp', title: localized('تأكيد حضور جديد', 'New RSVP'), description: localized('أكد نور حداد حضوره للمناسبة.', 'Nour Haddad confirmed attendance.'), href: '/dashboard/invitations/invitation-01/rsvp', isRead: false, createdAt: '2026-12-18T18:10:00Z' },
  { id: 'customer-notification-03', customerId, type: 'payment', title: localized('تم تسجيل دفعة', 'Payment recorded'), description: localized('تم تسجيل الدفعة الجزئية الأولى.', 'Your first partial payment was recorded.'), href: '/dashboard/payments', isRead: true, createdAt: '2026-12-18T13:40:00Z' },
  { id: 'customer-notification-04', customerId, type: 'hosting', title: localized('تذكير بالاستضافة', 'Hosting reminder'), description: localized('يمكنك تمديد صلاحية الرابط من صفحة الدعوة.', 'You can extend the invitation link from its page.'), href: '/dashboard/invitations/invitation-01', isRead: true, createdAt: '2026-12-16T10:00:00Z' },
])

export const customerSupportRequests: CustomerSupportRequest[] = customerSupportRequestSchema.array().parse([])

