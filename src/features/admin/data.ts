import { SITE_CURRENCY, convertLegacyMoney, convertLegacyPriceList } from '@/config/currency'
import { templateCatalog, templateCategories, templateColors, templateStyles } from '@/features/templates/data'
import { marketingContent } from '@/features/marketing/data'
import type { MarketingContent } from '@/types/marketing'
import { adminActivitySchema, adminCategorySchema, adminCouponSchema, adminDashboardSchema, adminInvitationSchema, adminOrderSchema, adminPackageSchema, adminPaymentSchema, adminSettingsSchema, customerSchema, guestRecordSchema, mediaLibraryAssetSchema, type AdminActivity, type AdminCategoryRecord, type AdminCoupon, type AdminInvitationRecord, type AdminOrder, type AdminPackageRecord, type AdminPayment, type AdminSettings, type Customer, type GuestRecord, type MediaLibraryAsset } from '@/types/admin'

const localized = (ar: string, en: string) => ({ ar, en })

export const adminCustomers: Customer[] = [
  { id: 'customer-01', name: localized('ليان العبدالله', 'Layan Alabdullah'), email: 'layan@example.com', phone: '+963 944 100 201', accountStatus: 'active', invitationsCount: 2, ordersCount: 2, totalSpend: convertLegacyMoney(348, 'USD'), currency: SITE_CURRENCY, lastActivityAt: '2026-12-18', createdAt: '2026-10-12', adminNotes: 'Prefers Arabic-first communication.' },
  { id: 'customer-02', name: localized('آدم منصور', 'Adam Mansour'), email: 'adam@example.com', phone: '+963 944 100 202', accountStatus: 'active', invitationsCount: 1, ordersCount: 1, totalSpend: convertLegacyMoney(129, 'USD'), currency: SITE_CURRENCY, lastActivityAt: '2026-12-17', createdAt: '2026-11-03', adminNotes: '' },
  { id: 'customer-03', name: localized('سارة ناصر', 'Sarah Nasser'), email: 'sarah@example.com', phone: '+963 944 100 203', accountStatus: 'invited', invitationsCount: 0, ordersCount: 0, totalSpend: convertLegacyMoney(0, 'USD'), currency: SITE_CURRENCY, lastActivityAt: '2026-12-15', createdAt: '2026-12-15', adminNotes: 'Waiting for first brief.' },
  { id: 'customer-04', name: localized('شركة مدار', 'Madar Studio'), email: 'hello@madar.example', phone: '+963 944 100 204', accountStatus: 'active', invitationsCount: 3, ordersCount: 4, totalSpend: convertLegacyMoney(890, 'USD'), currency: SITE_CURRENCY, lastActivityAt: '2026-12-11', createdAt: '2026-09-04', adminNotes: 'Business customer.' },
]

export const adminOrders: AdminOrder[] = [
  { id: 'order-1001', customerId: 'customer-01', customerName: 'Layan Alabdullah', templateId: 'template-01', templateName: localized('نور / زفاف', 'Noor / Wedding'), invitationId: 'invitation-01', status: 'awaiting_approval', paymentStatus: 'partial', currency: SITE_CURRENCY, subtotal: convertLegacyMoney(149, 'USD'), addOnsTotal: convertLegacyMoney(20, 'USD'), total: convertLegacyMoney(169, 'USD'), dueAmount: convertLegacyMoney(69, 'USD'), deliveryDate: '2026-12-22', createdAt: '2026-12-18', adminNotes: 'Waiting for final copy approval.', statusHistory: [{ status: 'pending_review', at: '2026-12-18', note: 'Order received' }, { status: 'awaiting_approval', at: '2026-12-19', note: 'Preview sent' }] },
  { id: 'order-1002', customerId: 'customer-02', customerName: 'Adam Mansour', templateId: 'template-02', templateName: localized('صفحة / تخرج', 'Safha / Graduation'), invitationId: 'invitation-02', status: 'in_progress', paymentStatus: 'paid', currency: SITE_CURRENCY, subtotal: convertLegacyMoney(129, 'USD'), addOnsTotal: convertLegacyMoney(0, 'USD'), total: convertLegacyMoney(129, 'USD'), dueAmount: convertLegacyMoney(0, 'USD'), deliveryDate: '2026-12-20', createdAt: '2026-12-17', adminNotes: '', statusHistory: [{ status: 'in_progress', at: '2026-12-17', note: 'Build started' }] },
  { id: 'order-1003', customerId: 'customer-04', customerName: 'Madar Studio', templateId: 'template-14', templateName: localized('أتوليه / افتتاح', 'Atelier / Opening'), invitationId: 'invitation-03', status: 'completed', paymentStatus: 'paid', currency: SITE_CURRENCY, subtotal: convertLegacyMoney(179, 'USD'), addOnsTotal: convertLegacyMoney(35, 'USD'), total: convertLegacyMoney(214, 'USD'), dueAmount: convertLegacyMoney(0, 'USD'), deliveryDate: '2026-12-10', createdAt: '2026-12-05', adminNotes: 'Delivered.', statusHistory: [{ status: 'completed', at: '2026-12-10', note: 'Invitation published' }] },
  { id: 'order-1004', customerId: 'customer-04', customerName: 'Madar Studio', templateId: 'template-15', templateName: localized('فوروم / مؤتمر', 'Forum / Conference'), invitationId: 'invitation-04', status: 'pending_review', paymentStatus: 'unpaid', currency: SITE_CURRENCY, subtotal: convertLegacyMoney(249, 'USD'), addOnsTotal: convertLegacyMoney(0, 'USD'), total: convertLegacyMoney(249, 'USD'), dueAmount: convertLegacyMoney(249, 'USD'), deliveryDate: '2026-12-28', createdAt: '2026-12-19', adminNotes: '', statusHistory: [{ status: 'pending_review', at: '2026-12-19', note: 'Manual order created' }] },
]

export const adminInvitations: AdminInvitationRecord[] = [
  { id: 'invitation-01', customerId: 'customer-01', customerName: 'Layan Alabdullah', templateId: 'template-01', templateName: localized('نور / زفاف', 'Noor / Wedding'), slug: 'layan-and-omar', orderId: 'order-1001', orderStatus: 'awaiting_approval', invitationStatus: 'awaiting_approval', publicationStatus: 'scheduled', expiresAt: '2027-01-30', rsvpCount: 54, viewCount: 321, features: ['rsvp', 'countdown', 'music_player'], eventTitle: 'Layan & Omar', eventDate: '2026-12-22', eventVenue: 'The Olive Hall', createdAt: '2026-12-18', updatedAt: '2026-12-19' },
  { id: 'invitation-02', customerId: 'customer-02', customerName: 'Adam Mansour', templateId: 'template-02', templateName: localized('صفحة / تخرج', 'Safha / Graduation'), slug: 'adam-graduation', orderId: 'order-1002', orderStatus: 'in_progress', invitationStatus: 'in_progress', publicationStatus: 'draft', rsvpCount: 0, viewCount: 12, features: ['rsvp', 'photo_gallery'], eventTitle: 'Adam graduation', eventDate: '2026-12-28', eventVenue: 'University Theatre', createdAt: '2026-12-17', updatedAt: '2026-12-18' },
  { id: 'invitation-03', customerId: 'customer-04', customerName: 'Madar Studio', templateId: 'template-14', templateName: localized('أتوليه / افتتاح', 'Atelier / Opening'), slug: 'madar-opening', orderId: 'order-1003', orderStatus: 'completed', invitationStatus: 'published', publicationStatus: 'published', expiresAt: '2027-03-01', rsvpCount: 112, viewCount: 640, features: ['rsvp', 'guestbook', 'location_map'], eventTitle: 'Madar Studio opening', eventDate: '2026-12-20', eventVenue: 'Atelier Madar', createdAt: '2026-12-05', updatedAt: '2026-12-10' },
  { id: 'invitation-04', customerId: 'customer-04', customerName: 'Madar Studio', templateId: 'template-15', templateName: localized('فوروم / مؤتمر', 'Forum / Conference'), slug: 'madar-forum', orderId: 'order-1004', orderStatus: 'pending_review', invitationStatus: 'pending_review', publicationStatus: 'draft', rsvpCount: 0, viewCount: 0, features: ['rsvp', 'event_timeline', 'location_map'], eventTitle: 'Madar forum', eventDate: '2027-01-08', eventVenue: 'Damascus Forum', createdAt: '2026-12-19', updatedAt: '2026-12-19' },
]

export const adminGuests: GuestRecord[] = [
  { id: 'guest-01', invitationId: 'invitation-01', invitationSlug: 'layan-and-omar', name: 'Nour Haddad', email: 'nour@example.com', phone: '+963 944 200 101', response: 'attending', plusOne: true, message: 'Looking forward to the evening.', respondedAt: '2026-12-18', createdAt: '2026-12-18' },
  { id: 'guest-02', invitationId: 'invitation-01', invitationSlug: 'layan-and-omar', name: 'Omar Saad', email: 'omar@example.com', phone: '+963 944 200 102', response: 'pending', plusOne: false, message: '', createdAt: '2026-12-18' },
  { id: 'guest-03', invitationId: 'invitation-03', invitationSlug: 'madar-opening', name: 'Hiba Studio', email: 'hiba@example.com', phone: '', response: 'attending', plusOne: false, message: 'Congratulations!', respondedAt: '2026-12-12', createdAt: '2026-12-11' },
  { id: 'guest-04', invitationId: 'invitation-03', invitationSlug: 'madar-opening', name: 'Fadi Khoury', email: 'fadi@example.com', phone: '', response: 'declined', plusOne: false, message: 'Wishing you a beautiful opening.', respondedAt: '2026-12-12', createdAt: '2026-12-11' },
]

export const adminPayments: AdminPayment[] = [
  { id: 'payment-01', orderId: 'order-1001', customerId: 'customer-01', customerName: 'Layan Alabdullah', amount: convertLegacyMoney(100, 'USD'), currency: SITE_CURRENCY, method: 'bank_transfer', status: 'partial', paidAt: '2026-12-18', receiptUrl: '/receipts/payment-01.pdf', note: 'Deposit', createdAt: '2026-12-18' },
  { id: 'payment-02', orderId: 'order-1002', customerId: 'customer-02', customerName: 'Adam Mansour', amount: convertLegacyMoney(129, 'USD'), currency: SITE_CURRENCY, method: 'manual', status: 'paid', paidAt: '2026-12-17', note: 'Manual confirmation', createdAt: '2026-12-17' },
  { id: 'payment-03', orderId: 'order-1003', customerId: 'customer-04', customerName: 'Madar Studio', amount: convertLegacyMoney(214, 'USD'), currency: SITE_CURRENCY, method: 'cash', status: 'paid', paidAt: '2026-12-06', note: '', createdAt: '2026-12-06' },
]

export const adminCoupons: AdminCoupon[] = [
  { id: 'coupon-01', code: 'WELCOME10', type: 'percentage', value: 10, expiresAt: '2027-02-01', usageLimit: 50, usedCount: 8, packageIds: [], isActive: true },
  { id: 'coupon-02', code: 'CHAPTER25', type: 'fixed', value: convertLegacyMoney(25, 'USD'), expiresAt: '2027-01-10', usageLimit: 20, usedCount: 3, packageIds: ['full-chapter'], isActive: true },
]

export const adminCategories: AdminCategoryRecord[] = [
  ...templateCategories.map((item, index) => ({ id: item.id, type: 'occasion' as const, name: localized(item.id, item.id), slug: item.id, order: index + 1, isVisible: true, templateCount: templateCatalog.filter((template) => template.categoryIds.includes(item.id)).length })),
  ...templateStyles.map((item, index) => ({ id: `style-${item.id}`, type: 'style' as const, name: localized(item.id, item.id), slug: item.id, order: index + 1, isVisible: true, templateCount: templateCatalog.filter((template) => template.styles.includes(item.id)).length })),
  ...templateColors.map((item, index) => ({ id: `color-${item.id}`, type: 'color' as const, name: localized(item.id, item.id), slug: item.id, color: item.hex, order: index + 1, isVisible: true, templateCount: templateCatalog.filter((template) => template.colors.some((color) => color.id === item.id)).length })),
]

export const adminPackages: AdminPackageRecord[] = [
  { id: 'beginning', slug: 'beginning', name: localized('البداية', 'The beginning'), description: localized('للتجربة الأولى.', 'A simple starting point.'), price: convertLegacyMoney(0, 'USD'), currency: SITE_CURRENCY, includedFeatures: [], highlighted: false, addOnPrices: convertLegacyPriceList({ rsvp: 10, music_player: 8 }, 'USD'), hostingMonths: 1, guestLimit: 50, editLimit: 1, isFeatured: false, isVisible: true },
  { id: 'full-chapter', slug: 'full-chapter', name: localized('الفصل الكامل', 'The full chapter'), description: localized('دعوة أنيقة جاهزة للمشاركة.', 'A refined invitation ready to share.'), price: convertLegacyMoney(149, 'USD'), currency: SITE_CURRENCY, includedFeatures: ['rsvp', 'countdown', 'music_player', 'photo_gallery'], highlighted: true, addOnPrices: convertLegacyPriceList({ guestbook: 12, personalized_links: 18 }, 'USD'), hostingMonths: 12, guestLimit: 300, editLimit: 5, isFeatured: true, isVisible: true },
  { id: 'bespoke', slug: 'bespoke', name: localized('حكاية خاصة', 'A story of your own'), description: localized('تجربة مصممة حولك.', 'A bespoke experience shaped around you.'), price: convertLegacyMoney(850, 'USD'), currency: SITE_CURRENCY, includedFeatures: ['rsvp', 'guestbook', 'countdown', 'photo_gallery', 'music_player', 'event_timeline', 'location_map'], highlighted: false, addOnPrices: convertLegacyPriceList({}, 'USD'), hostingMonths: 12, guestLimit: 1000, editLimit: 10, isFeatured: false, isVisible: true },
]

export const adminMedia: MediaLibraryAsset[] = [
  { id: 'media-01', name: 'noor-cover.svg', kind: 'image', mimeType: 'image/svg+xml', url: '/templates/noor-01.svg', size: 18400, alt: localized('غلاف قالب نور', 'Noor template cover'), folder: 'templates', createdAt: '2026-12-01' },
  { id: 'media-02', name: 'safha-cover.svg', kind: 'image', mimeType: 'image/svg+xml', url: '/templates/safha-01.svg', size: 20600, alt: localized('غلاف قالب صفحة', 'Safha template cover'), folder: 'templates', createdAt: '2026-11-18' },
  { id: 'media-03', name: 'brand-mark.svg', kind: 'image', mimeType: 'image/svg+xml', url: '/favicon.svg', size: 4200, alt: localized('هوية رِواية', 'Riwaya brand mark'), folder: 'brand', createdAt: '2026-10-01' },
]

export const adminActivities: AdminActivity[] = [
  { id: 'activity-01', type: 'order', title: localized('طلب جديد', 'New order'), description: localized('تم استلام طلب منتدى من مدار ستوديو.', 'A Forum order was received from Madar Studio.'), createdAt: '2026-12-19T08:30:00Z' },
  { id: 'activity-02', type: 'rsvp', title: localized('تأكيد حضور', 'RSVP received'), description: localized('أكد نور حداد حضوره.', 'Nour Haddad confirmed attendance.'), createdAt: '2026-12-18T18:10:00Z' },
  { id: 'activity-03', type: 'payment', title: localized('دفعة مسجلة', 'Payment recorded'), description: localized('تم تسجيل دفعة جزئية للطلب 1001.', 'A partial payment was recorded for order 1001.'), createdAt: '2026-12-18T13:40:00Z' },
]

export const adminSettings: AdminSettings = adminSettingsSchema.parse({ projectName: 'RIWAYA', projectNameAr: 'رِواية', defaultCurrency: SITE_CURRENCY, enabledLanguages: ['ar', 'en'], defaultHostingMonths: 12, notificationChannels: ['email', 'whatsapp'], telegramConfigured: false })

export const adminContent: MarketingContent = marketingContent

export const adminContentSettings = {
  tagline: localized('لحظات تُعاش وروايات تُروى.', 'Moments lived, stories told.'),
  contactEmail: 'hello@riwaya.example',
  whatsapp: '+963 944 100 000',
  instagram: '@riwaya.invites',
  featuredTemplateIds: templateCatalog.filter((template) => template.isFeatured).map((template) => template.id),
  faqNote: localized('يمكن تعديل الأسئلة من لوحة الإدارة.', 'FAQs can be updated from the admin panel.'),
}

export const adminNotifications = [
  { id: 'notification-01', title: localized('طلب يحتاج مراجعة', 'An order needs review'), read: false, createdAt: '2026-12-19' },
  { id: 'notification-02', title: localized('تأكيد حضور جديد', 'New RSVP received'), read: false, createdAt: '2026-12-18' },
]

const dashboard = adminDashboardSchema.parse({
  dataMode: 'mock',
  stats: { customers: adminCustomers.length, newOrders: 2, activeOrders: 2, activeInvitations: 3, pendingApproval: 1, revenue: convertLegacyMoney(443, 'USD'), due: convertLegacyMoney(318, 'USD'), rsvpConfirmed: 166 },
  revenueSeries: [
    { date: '12/13', revenue: convertLegacyMoney(0, 'USD'), orders: 0 }, { date: '12/14', revenue: convertLegacyMoney(149, 'USD'), orders: 1 }, { date: '12/15', revenue: convertLegacyMoney(0, 'USD'), orders: 0 }, { date: '12/16', revenue: convertLegacyMoney(129, 'USD'), orders: 1 }, { date: '12/17', revenue: convertLegacyMoney(0, 'USD'), orders: 0 }, { date: '12/18', revenue: convertLegacyMoney(100, 'USD'), orders: 1 }, { date: '12/19', revenue: convertLegacyMoney(65, 'USD'), orders: 1 },
  ],
  occasionDistribution: [
    { categoryId: 'wedding', value: 1 }, { categoryId: 'graduation', value: 1 }, { categoryId: 'opening', value: 1 }, { categoryId: 'conference', value: 1 },
  ],
  popularTemplates: [
    { templateId: 'template-01', name: localized('نور / زفاف', 'Noor / Wedding'), orders: 8 }, { templateId: 'template-02', name: localized('صفحة / تخرج', 'Safha / Graduation'), orders: 6 }, { templateId: 'template-14', name: localized('أتوليه / افتتاح', 'Atelier / Opening'), orders: 4 },
  ],
  upcomingEvents: [
    { id: 'event-01', title: 'Layan & Omar', date: '2026-12-22', invitationId: 'invitation-01' }, { id: 'event-02', title: 'Adam graduation', date: '2026-12-28', invitationId: 'invitation-02' },
  ],
  recentOrders: adminOrders,
  recentActivity: adminActivities,
})

export const adminDashboard = dashboard

export const validateAdminMockData = () => {
  customerSchema.array().parse(adminCustomers)
  adminOrderSchema.array().parse(adminOrders)
  adminInvitationSchema.array().parse(adminInvitations)
  guestRecordSchema.array().parse(adminGuests)
  adminPaymentSchema.array().parse(adminPayments)
  adminCouponSchema.array().parse(adminCoupons)
  adminCategorySchema.array().parse(adminCategories)
  adminPackageSchema.array().parse(adminPackages)
  mediaLibraryAssetSchema.array().parse(adminMedia)
  adminActivitySchema.array().parse(adminActivities)
  return true
}
