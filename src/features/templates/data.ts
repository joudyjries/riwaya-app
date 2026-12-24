import { SITE_CURRENCY, convertLegacyMoney } from '@/config/currency'
import { invitationTemplateSchema, type InvitationTemplate } from '@/types/template'

export const templateCategories = [
  { id: 'wedding', labelKey: 'occasions.wedding', icon: 'heart' },
  { id: 'engagement', labelKey: 'occasions.engagement', icon: 'ring' },
  { id: 'graduation', labelKey: 'occasions.graduation', icon: 'graduation' },
  { id: 'birth', labelKey: 'occasions.birth', icon: 'gift' },
  { id: 'birthday', labelKey: 'occasions.birthday', icon: 'cake' },
  { id: 'opening', labelKey: 'occasions.opening', icon: 'store' },
  { id: 'conference', labelKey: 'occasions.conference', icon: 'users' },
  { id: 'special', labelKey: 'occasions.special', icon: 'sparkles' },
] as const

export const templateStyles = [
  { id: 'royal', labelKey: 'templates.styles.royal' },
  { id: 'classic', labelKey: 'templates.styles.classic' },
  { id: 'minimal', labelKey: 'templates.styles.minimal' },
  { id: 'floral', labelKey: 'templates.styles.floral' },
  { id: 'modern', labelKey: 'templates.styles.modern' },
  { id: 'cinematic', labelKey: 'templates.styles.cinematic' },
] as const

export const templateColors = [
  { id: 'plum', labelKey: 'templates.colors.plum', hex: '#241230' },
  { id: 'champagne', labelKey: 'templates.colors.champagne', hex: '#F4D9A4' },
  { id: 'lavender', labelKey: 'templates.colors.lavender', hex: '#9E8FB0' },
  { id: 'terracotta', labelKey: 'templates.colors.terracotta', hex: '#D6B8A7' },
  { id: 'olive', labelKey: 'templates.colors.olive', hex: '#B1AA8C' },
  { id: 'slate', labelKey: 'templates.colors.slate', hex: '#8D9A9D' },
] as const

export const templateFeatures = [
  { id: 'rsvp', labelKey: 'templates.featureLabels.rsvp' },
  { id: 'countdown', labelKey: 'templates.featureLabels.countdown' },
  { id: 'music', labelKey: 'templates.featureLabels.music' },
  { id: 'guest-management', labelKey: 'templates.featureLabels.guestManagement' },
  { id: 'multi-language', labelKey: 'templates.featureLabels.multiLanguage' },
  { id: 'gallery', labelKey: 'templates.featureLabels.gallery' },
] as const

const rawTemplates: Array<Omit<InvitationTemplate, 'currency'> & { currency?: string }> = [
  {
    id: 'template-01', slug: 'noor-wedding',
    name: { ar: 'نور / زفاف', en: 'Noor / Wedding' },
    description: { ar: 'دعوة زفاف سينمائية بإيقاع تحريري ناعم وتفاصيل ذهبية هادئة.', en: 'A cinematic wedding invitation with a soft editorial rhythm.' },
    categoryIds: ['wedding'], styles: ['royal', 'cinematic'], colors: [templateColors[0], templateColors[1]],
    coverImage: '/templates/noor-01.svg', gallery: ['/templates/noor-01.svg', '/templates/noor-02.svg'], demoUrl: '/invite/noor-wedding', status: 'ready', price: 149, currency: 'SAR', deliveryTime: { value: 1, unit: 'days' }, features: ['rsvp', 'countdown', 'music', 'multi-language'], supportedLanguages: ['ar', 'en'], isFeatured: true, isPublished: true, allowEmbed: true, createdAt: '2026-10-01', updatedAt: '2026-12-01',
  },
  {
    id: 'template-02', slug: 'safha-graduation',
    name: { ar: 'صفحة / تخرج', en: 'Safha / Graduation' },
    description: { ar: 'قالب واثق يحتفي بإنجاز كبير عبر حروف واضحة وتكوين معاصر.', en: 'A confident, typographic template for a milestone worth marking.' },
    categoryIds: ['graduation'], styles: ['modern', 'minimal'], colors: [templateColors[2], templateColors[1]],
    coverImage: '/templates/safha-01.svg', gallery: ['/templates/safha-01.svg', '/templates/safha-02.svg'], demoUrl: '/invite/safha-graduation', status: 'ready', price: 99, currency: 'SAR', deliveryTime: { value: 1, unit: 'days' }, features: ['rsvp', 'gallery', 'multi-language'], supportedLanguages: ['ar', 'en'], isFeatured: true, isPublished: true, allowEmbed: true, createdAt: '2026-09-10', updatedAt: '2026-11-18',
  },
  {
    id: 'template-03', slug: 'first-light-birth',
    name: { ar: 'ضوء أول / مولود', en: 'First Light / Birth' },
    description: { ar: 'مساحة حميمة وحنونة للاحتفال ببداية جديدة لا تشبه سواها.', en: 'A tender, intimate canvas for welcoming a new beginning.' },
    categoryIds: ['birth'], styles: ['floral', 'classic'], colors: [templateColors[3], templateColors[1]],
    coverImage: '/templates/first-light-01.svg', gallery: ['/templates/first-light-01.svg', '/templates/first-light-02.svg'], status: 'on_demand', price: 850, currency: 'SAR', deliveryTime: { value: 2, unit: 'weeks' }, features: ['rsvp', 'music', 'gallery', 'multi-language'], supportedLanguages: ['ar', 'en'], isFeatured: true, isPublished: true, allowEmbed: false, createdAt: '2026-09-01', updatedAt: '2026-10-28',
  },
  {
    id: 'template-04', slug: 'afterglow-birthday',
    name: { ar: 'أفترغلو / ميلاد', en: 'Afterglow / Birthday' },
    description: { ar: 'تكوين مرح ولون دافئ ومساحة صغيرة لمفاجأة جميلة.', en: 'Playful composition, warm colour, and a little room for surprise.' },
    categoryIds: ['birthday'], styles: ['modern', 'cinematic'], colors: [templateColors[3], templateColors[0]],
    coverImage: '/templates/afterglow-01.svg', gallery: ['/templates/afterglow-01.svg', '/templates/afterglow-02.svg'], status: 'coming_soon', features: ['rsvp', 'countdown', 'music'], supportedLanguages: ['ar', 'en'], isFeatured: false, isPublished: true, allowEmbed: false, createdAt: '2026-08-10', updatedAt: '2026-09-10',
  },
  {
    id: 'template-05', slug: 'threshold-opening',
    name: { ar: 'عتبة / افتتاح', en: 'Threshold / Opening' },
    description: { ar: 'دعوة متزنة لمكان جديد وفصل جديد وضيوف يشاركونك البداية.', en: 'A poised invitation for a new place, a new chapter, and new guests.' },
    categoryIds: ['opening'], styles: ['minimal', 'modern'], colors: [templateColors[4], templateColors[0]],
    coverImage: '/templates/threshold-01.svg', gallery: ['/templates/threshold-01.svg', '/templates/threshold-02.svg'], status: 'on_demand', price: 1200, currency: 'SAR', deliveryTime: { value: 2, unit: 'weeks' }, features: ['rsvp', 'guest-management', 'multi-language'], supportedLanguages: ['ar', 'en'], isFeatured: false, isPublished: true, allowEmbed: false, createdAt: '2026-07-12', updatedAt: '2026-08-22',
  },
  {
    id: 'template-06', slug: 'common-ground-conference',
    name: { ar: 'مساحة مشتركة / مؤتمر', en: 'Common Ground / Conference' },
    description: { ar: 'نظام معاصر ومنظم للتجمعات التي تستحق حضوراً واضحاً.', en: 'A structured, contemporary system for thoughtful gatherings.' },
    categoryIds: ['conference'], styles: ['modern', 'minimal'], colors: [templateColors[5], templateColors[0]],
    coverImage: '/templates/common-ground-01.svg', gallery: ['/templates/common-ground-01.svg', '/templates/common-ground-02.svg'], status: 'draft', features: ['rsvp', 'guest-management', 'multi-language'], supportedLanguages: ['ar', 'en'], isFeatured: false, isPublished: false, allowEmbed: false, createdAt: '2026-06-12', updatedAt: '2026-07-12',
  },
  {
    id: 'template-07', slug: 'mira-engagement',
    name: { ar: 'ميرا / خطوبة', en: 'Mira / Engagement' },
    description: { ar: 'مساحة راقية لبداية حميمة، بتكوين رقيق يترك للفرح مكانه.', en: 'A refined engagement canvas for an intimate beginning.' },
    categoryIds: ['engagement'], styles: ['classic', 'floral'], colors: [templateColors[3], templateColors[1]],
    coverImage: '/templates/noor-02.svg', gallery: ['/templates/noor-02.svg', '/templates/first-light-02.svg'], status: 'on_demand', price: 850, currency: 'SAR', deliveryTime: { value: 2, unit: 'weeks' }, features: ['rsvp', 'music', 'multi-language'], supportedLanguages: ['ar', 'en'], isFeatured: false, isPublished: true, allowEmbed: false, createdAt: '2026-07-10', updatedAt: '2026-08-12',
  },
  {
    id: 'template-08', slug: 'chapter-special',
    name: { ar: 'فصل / مناسبة خاصة', en: 'Chapter / Special occasion' },
    description: { ar: 'نظام تحريري مرن للحظة لا تحتاج إلى تصنيف كي تكون مهمة.', en: 'A flexible editorial system for a moment that has no category.' },
    categoryIds: ['special'], styles: ['cinematic', 'modern'], colors: [templateColors[5], templateColors[0]],
    coverImage: '/templates/threshold-02.svg', gallery: ['/templates/threshold-02.svg', '/templates/common-ground-01.svg'], status: 'on_demand', price: 950, currency: 'SAR', deliveryTime: { value: 2, unit: 'weeks' }, features: ['rsvp', 'countdown', 'guest-management'], supportedLanguages: ['ar', 'en'], isFeatured: false, isPublished: true, allowEmbed: false, createdAt: '2026-06-10', updatedAt: '2026-07-24',
  },
  {
    id: 'template-09', slug: 'alma-wedding',
    name: { ar: 'ألما / زفاف', en: 'Alma / Wedding' },
    description: { ar: 'كلاسيكية دافئة بلمسة نباتية لزفاف يحتفظ بأناقته بهدوء.', en: 'Warm classicism with a botanical note for an elegantly quiet wedding.' },
    categoryIds: ['wedding'], styles: ['classic', 'floral'], colors: [templateColors[3], templateColors[1]],
    coverImage: '/templates/first-light-02.svg', gallery: ['/templates/first-light-02.svg', '/templates/noor-02.svg'], demoUrl: '/invite/alma-wedding', status: 'ready', price: 199, currency: 'SAR', deliveryTime: { value: 1, unit: 'days' }, features: ['rsvp', 'countdown', 'music', 'gallery'], supportedLanguages: ['ar', 'en'], isFeatured: true, isPublished: true, allowEmbed: true, createdAt: '2026-11-01', updatedAt: '2026-12-08',
  },
  {
    id: 'template-10', slug: 'rimal-engagement',
    name: { ar: 'رِمال / خطوبة', en: 'Rimal / Engagement' },
    description: { ar: 'حضور ملكي ناعم يترك مساحة للفرح وللأسماء أن تتقدم.', en: 'Soft royal presence that lets the joy and the names lead.' },
    categoryIds: ['engagement'], styles: ['royal', 'classic'], colors: [templateColors[0], templateColors[1]],
    coverImage: '/templates/noor-01.svg', gallery: ['/templates/noor-01.svg', '/templates/threshold-02.svg'], demoUrl: '/invite/rimal-engagement', status: 'ready', price: 179, currency: 'SAR', deliveryTime: { value: 1, unit: 'days' }, features: ['rsvp', 'music', 'multi-language'], supportedLanguages: ['ar', 'en'], isFeatured: false, isPublished: true, allowEmbed: true, createdAt: '2026-10-20', updatedAt: '2026-12-05',
  },
  {
    id: 'template-11', slug: 'orbit-graduation',
    name: { ar: 'مدار / تخرج', en: 'Orbit / Graduation' },
    description: { ar: 'تكوين هندسي معاصر لمرحلة تستحق أن تُرى من زاوية جديدة.', en: 'A contemporary geometric composition for a milestone seen from a new angle.' },
    categoryIds: ['graduation'], styles: ['modern', 'cinematic'], colors: [templateColors[5], templateColors[2]],
    coverImage: '/templates/common-ground-01.svg', gallery: ['/templates/common-ground-01.svg', '/templates/safha-01.svg'], demoUrl: '/invite/orbit-graduation', status: 'ready', price: 129, currency: 'SAR', deliveryTime: { value: 1, unit: 'days' }, features: ['rsvp', 'gallery', 'multi-language'], supportedLanguages: ['ar', 'en'], isFeatured: true, isPublished: true, allowEmbed: true, createdAt: '2026-10-12', updatedAt: '2026-11-30',
  },
  {
    id: 'template-12', slug: 'dawn-birth',
    name: { ar: 'فجر / مولود', en: 'Dawn / Birth' },
    description: { ar: 'هدوء عاجي ودفء وردي لاستقبال بداية صغيرة وكبيرة في آن واحد.', en: 'Ivory calm and warm blush for a beginning that is both small and enormous.' },
    categoryIds: ['birth'], styles: ['minimal', 'floral'], colors: [templateColors[3], templateColors[1]],
    coverImage: '/templates/first-light-01.svg', gallery: ['/templates/first-light-01.svg', '/templates/first-light-02.svg'], demoUrl: '/invite/dawn-birth', status: 'ready', price: 159, currency: 'SAR', deliveryTime: { value: 1, unit: 'days' }, features: ['rsvp', 'music', 'gallery'], supportedLanguages: ['ar', 'en'], isFeatured: false, isPublished: true, allowEmbed: true, createdAt: '2026-10-02', updatedAt: '2026-11-24',
  },
  {
    id: 'template-13', slug: 'confetti-birthday',
    name: { ar: 'كونفيتي / ميلاد', en: 'Confetti / Birthday' },
    description: { ar: 'طاقة احتفالية متوازنة، مرحة من دون أن تفقد أناقتها.', en: 'Balanced celebration energy, playful without losing its polish.' },
    categoryIds: ['birthday'], styles: ['modern', 'floral'], colors: [templateColors[3], templateColors[2]],
    coverImage: '/templates/afterglow-01.svg', gallery: ['/templates/afterglow-01.svg', '/templates/afterglow-02.svg'], demoUrl: '/invite/confetti-birthday', status: 'ready', price: 119, currency: 'SAR', deliveryTime: { value: 1, unit: 'days' }, features: ['rsvp', 'countdown', 'music'], supportedLanguages: ['ar', 'en'], isFeatured: true, isPublished: true, allowEmbed: true, createdAt: '2026-09-20', updatedAt: '2026-11-20',
  },
  {
    id: 'template-14', slug: 'atelier-opening',
    name: { ar: 'أتولييه / افتتاح', en: 'Atelier / Opening' },
    description: { ar: 'دعوة أنيقة لمكان يفتح أبوابه للمرة الأولى.', en: 'An elegant invitation for a place opening its doors for the first time.' },
    categoryIds: ['opening'], styles: ['classic', 'modern'], colors: [templateColors[4], templateColors[1]],
    coverImage: '/templates/threshold-01.svg', gallery: ['/templates/threshold-01.svg', '/templates/threshold-02.svg'], demoUrl: '/invite/atelier-opening', status: 'ready', price: 179, currency: 'SAR', deliveryTime: { value: 1, unit: 'days' }, features: ['rsvp', 'guest-management', 'multi-language'], supportedLanguages: ['ar', 'en'], isFeatured: false, isPublished: true, allowEmbed: true, createdAt: '2026-09-12', updatedAt: '2026-11-14',
  },
  {
    id: 'template-15', slug: 'forum-conference',
    name: { ar: 'فوروم / مؤتمر', en: 'Forum / Conference' },
    description: { ar: 'نظام واضح ومرن لمؤتمر يهمه الحضور قبل الزحام.', en: 'A clear, flexible system for a conference that values presence over noise.' },
    categoryIds: ['conference'], styles: ['minimal', 'modern'], colors: [templateColors[5], templateColors[0]],
    coverImage: '/templates/common-ground-01.svg', gallery: ['/templates/common-ground-01.svg', '/templates/threshold-02.svg'], demoUrl: '/invite/forum-conference', status: 'ready', price: 249, currency: 'SAR', deliveryTime: { value: 1, unit: 'days' }, features: ['rsvp', 'guest-management', 'multi-language', 'gallery'], supportedLanguages: ['ar', 'en'], isFeatured: false, isPublished: true, allowEmbed: true, createdAt: '2026-08-18', updatedAt: '2026-11-02',
  },
]

export const templateCatalog = invitationTemplateSchema.array().parse(rawTemplates.map((template) => ({
  ...template,
  price: template.price === undefined ? undefined : convertLegacyMoney(template.price, template.currency ?? 'SAR'),
  currency: SITE_CURRENCY,
})))
