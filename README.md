# RIWAYA | رِواية

الأساس التسويقي لمنصة دعوات إلكترونية تفاعلية لجميع أنواع المناسبات، مبني على React وTypeScript وVite وTailwind CSS v4.

## المرحلة الثانية

- Homepage تسويقية كاملة بأسلوب Luxury Editorial: Hero بإطارات موبايل، مناسبات، قوالب مميزة، تجربة الدعوة التفاعلية، المميزات، رحلة الإنشاء، الباقات، FAQ وFinal CTA.
- صفحات عامة: About، How It Works، Pricing، Contact، FAQ، Privacy Policy وTerms & Conditions.
- Motion وGSAP للحركة المدروسة مع احترام `prefers-reduced-motion`، وتجنب Scroll Hijacking.
- Floating WhatsApp CTA، Mobile CTA، Mobile Navigation وPage Transitions خفيفة.
- محتوى التسويق والقوالب والباقات وFAQ مفصول في Mock Service قابل للاستبدال بواجهة Laravel/Admin.
- حالات القوالب: `ready`, `on_demand`, `coming_soon`, `draft`، مع صور SVG محلية محسنة و`demoUrl` اختياري.
- Dynamic SEO لكل صفحة مع Open Graph، Twitter metadata، Canonical، JSON-LD، Sitemap وRobots.
- إعداد Cloudflare Pages عبر `_redirects` و`_headers`، مع تقسيم حزم React والبيانات والأيقونات في Vite.
- لا يوجد نجاح وهمي في نموذج التواصل: يتم فتح عميل البريد عبر `mailto` لإكمال الإرسال. المصادقة معطلة بصراحة حتى ربط Laravel API.

## المرحلة الثالثة

- معرض قوالب متجاوب على `/templates` مع بحث، فلاتر URL، ترتيب، Pagination تدريجية، Skeleton، Empty State، Bottom Sheet للموبايل ومفضلة محلية.
- صفحة تفاصيل ديناميكية لكل قالب على `/templates/:slug`، مع معرض صور، إطار موبايل، ألوان، أنماط، مميزات، سعر، مدة تنفيذ، لغات، قوالب مشابهة وCTA ثابت للموبايل.
- معاينة مستقلة على `/templates/:slug/preview` للقوالب الجاهزة عبر `demoUrl`، مع أحجام Mobile/Tablet/Desktop، Fullscreen، إعادة التشغيل، فتح مستقل ومعالجة بديلة عند تعذر التضمين.
- نموذج قوالب قابل للمشاركة مع Cloudflare Backend باستخدام Zod، وبيانات Mock منظمة لـ 15 قالباً: 9 جاهزة، تصاميم حسب الطلب، قالب قادم ومسودة غير منشورة.
- Zustand لمفضلة القوالب، TanStack Query لخدمة البحث والفلترة والترتيب والصفحات، وService Layer جاهز للاستبدال بواجهة D1/Workers/R2 لاحقاً.
- تم الحفاظ على RTL/LTR، Accessibility، `prefers-reduced-motion`، SEO الديناميكي، JSON-LD، Sitemap وCloudflare SPA fallback.

## المرحلة الرابعة

- تم تحويل `/create-invitation` إلى Multi-Step Wizard من ست خطوات: المناسبة والقالب، التفاصيل، التخصيص، المميزات، المعاينة، والباقة والتأكيد.
- Schema-Based Forms باستخدام React Hook Form وZod، مع إعدادات ديناميكية حسب المناسبة والقالب دون تكرار نموذج لكل حالة.
- Template Adapter يحدد الحقول، الألوان، الخطوط، الأقسام، المميزات، صلاحيات التخصيص ونمط المعاينة لكل قالب.
- معاينة محلية متزامنة مع البيانات والتخصيصات بأحجام Mobile/Tablet/Desktop، مع توضيح صريح عندما يكون القالب تصوريًا أو عندما لا يدعم رابط خارجي تخصيصاً مباشراً.
- Zustand Persist للمسودات المتعددة، حفظ تلقائي، استعادة بعد تحديث الصفحة، حذف بتأكيد، وتحذير عند مغادرة الصفحة قبل اكتمال الحفظ.
- Media Service محلي للصور والموسيقى مع التحقق من النوع والحجم، ضغط الصور، Data URL للمعاينة، إعادة الترتيب وحالات التحميل والأخطاء، ومهيأ للانتقال إلى R2.
- حالات الدعوة والطلب منفصلة، وحساب تكلفة تجريبي ديناميكي للقالب والباقة والإضافات دون تفعيل الدفع الحقيقي.

## المرحلة الخامسة

- لوحة إدارة متجاوبة تحت `/admin` مع Sidebar قابلة للتمرير، Top Navigation، بحث عام، إشعارات، قائمة مستخدم، Mobile Navigation وRTL/LTR.
- مسارات مستقلة محملة كسولاً للوحدات: Dashboard، Templates، Categories، Orders، Invitations، Customers، Guests، Packages، Payments، Coupons، Content، Media، Reports وSettings.
- Dashboard بمؤشرات العملاء والطلبات والدعوات والإيرادات والمستحقات وRSVP، مع Recharts لمسار الإيرادات وتوزيع المناسبات والقوالب الأكثر طلباً، مع وسم واضح للبيانات التجريبية.
- خدمة `admin.service.ts` ونماذج Zod مشتركة في `types/admin.ts` وبيانات Mock منظمة، مع Zustand Persist لتعديل القوالب والعملاء والتصنيفات والباقات والكوبونات والمحتوى والوسائط محلياً.
- إدارة القوالب تدعم الإضافة والتعديل والحذف والأرشفة والنسخ والتمييز، الحقول العربية/الإنجليزية، الصور، الحالة، السعر، المميزات ورابط المعاينة الاختياري، مع بقاء القوالب التسعة المبرمجة مرتبطة بمعايناتها الموجودة فقط.
- إدارة الطلبات والدعوات تفصل بين حالة الطلب وحالة نشر الدعوة، وتدعم سجل الحالة، الملاحظات، روابط الدعوة، معاينة QR محلية، وعمليات النسخ والتصدير.
- إدارة المدعوين محصورة بالدعوة المختارة مع RSVP وplus-one والرسائل والتصدير، وإدارة دفعات تجريبية بعملات SYP/USD/SAR دون بوابة دفع حقيقية.
- صفحات المحتوى والوسائط والإعدادات والتقارير مجهزة للانتقال إلى Workers/Hono وD1 وR2؛ المحتوى المميز وإعدادات الشعار مشتركة مع الصفحة العامة عبر التخزين المحلي.
- إضافة Recharts وتقسيمها في حزمة مستقلة ضمن Vite، مع الحفاظ على Route-Based Lazy Loading وحزم React والبيانات والأيقونات.

## المرحلة السادسة

- مساحة عميل متجاوبة تحت `/dashboard` مع `CustomerLayout`: Sidebar لسطح المكتب، Bottom Navigation للموبايل، تبديل اللغة، الإشعارات، قائمة الحساب، وإجراءات سريعة.
- لوحة overview تعرض الدعوات والطلبات والمدعوين والحضور والدفعات والحدث القادم مع عدّ تنازلي وملخص التهاني.
- صفحات العميل: الدعوات، تفاصيل الدعوة، المدعوون، RSVP، دفتر التهاني، الطلبات، تفاصيل الطلب، الدفعات، والملف الشخصي.
- خدمة `customer.service.ts` تعزل بيانات العميل التجريبية عن بقية العملاء وتوفر طبقة قابلة للاستبدال بواجهات Workers/D1 لاحقاً، مع Zustand Persist لملف العميل والرسائل وطلبات الدعم.
- إدارة المدعوين تدعم الإضافة والتعديل والحذف، البحث والتصفية، استيراد CSV مع معاينة وتجاوز التكرار، التصدير، plus-one، والروابط الشخصية.
- جاهزية RSVP وGuestbook والمشاركة وQR ورفع الإيصالات ضمن واجهات Mock واضحة؛ لا يوجد مسح QR حقيقي أو بوابة دفع أو مصادقة حقيقية في هذه المرحلة.
- الطلبات تعرض Timeline للحالات، اعتماد الدعوة، وطلب الدعم. تم فصل حالات الطلب عن حالة نشر الدعوة، مع حفظ التعديلات محلياً وربط جميع النصوص بـ i18next.
- تم التحقق من `npm run lint` و`npm run build`، كما أعادت مسارات لوحة العميل الأساسية استجابة HTTP `200` أثناء اختبار التشغيل المحلي.

## المرحلة السابعة

- محرك مركزي للدعوات تحت `/invite/:slug` و`/invite/:slug/g/:token`، مع `/invite/:slug/preview?key=riwaya-demo-preview` للمعاينة المحمية و`/invite/:slug/check-in` لتسجيل الحضور.
- `InvitationRenderData` وZod API Contracts موحدة للمناسبة، الضيف، القالب، الإصدار، الأقسام، الوسائط، دورة الحياة، RSVP، Guestbook، Check-in والزيارات.
- Template Registry مع Dynamic Imports وAdapters داخلية/خارجية وإصدار `templateVersion`؛ القوالب الداخلية التسعة مسجلة دون إعادة بناء تصاميمها الأصلية.
- أقسام مستقلة قابلة لإعادة الاستخدام: Opening Experience، Hero، Guest Greeting، Message، Countdown، Details، Timeline، Gallery، Video، Music، Location، Calendar، RSVP، Guestbook، Sharing وFooter.
- افتتاحية قابلة للتخطي وتراعي `prefers-reduced-motion`، وتشغيل الموسيقى بعد تفاعل الضيف فقط، مع تصميم مستقل بصرياً لكل عائلة قوالب.
- روابط شخصية Tokens تجريبية غير مكشوفة في الدعوة العامة، ردود RSVP قابلة للتحديث، رسائل تهنئة مع مراجعة، plus-one، تسجيل حضور يدوي/كاميرا BarcodeDetector عند توفره، وحالات draft/scheduled/published/suspended/expired/archived/memory_mode.
- بيانات اختبارية مستقلة للزفاف والتخرج والمواليد، مع وضع ذكريات يخفي RSVP والعد التنازلي ويحافظ على الرابط الأصلي.
- `invitation-engine.service.ts` يستخدم Mock Store مستمراً، ويزامن عمليات RSVP والتهنئات والحضور مع مخازن العميل/الإدارة عند توفر سجل مطابق. الحماية الحقيقية وRate Limiting وTurnstile وD1/R2 مؤجلة للمرحلة الثامنة.
- توثيق ربط القوالب الخارجية والعقود المطلوبة موجود في [`TEMPLATE_INTEGRATION.md`](TEMPLATE_INTEGRATION.md).

## الهيكلية

```text
src/
├── app/                 # Providers و Error Boundary
├── components/
│   ├── ui/              # Design system primitives
│   ├── admin/           # Admin headers, tables, filters, status and metrics
│   ├── customer/        # Customer headers, metrics, tables and mobile navigation
│   └── shared/          # Navigation, phones, cards, SEO, motion helpers
├── config/              # Site and navigation config
├── features/
│   ├── admin/           # Admin mock catalog and dashboard seed data
│   ├── customer/        # Customer profile, guestbook and notification seed data
│   ├── invitations/     # Central invitation data, registry, adapters and reusable sections
│   ├── marketing/       # Marketing content catalog
│   └── templates/       # Invitation template catalog
├── hooks/               # Reusable hooks، ومنها GSAP entrance
├── i18n/                # Arabic and English resources
├── layouts/             # Public, Admin, Customer, Invitation
├── lib/                 # Small framework-agnostic helpers
├── pages/               # Route-level page modules
├── routes/              # Browser router and lazy route setup
├── services/            # Axios client, marketing, template, admin, customer and invitation engine services
├── stores/              # Zustand stores, including customer and invitation runtime persistence
├── styles/              # Tailwind import and global tokens
└── types/               # Shared domain types and invitation engine API contracts
public/
├── templates/           # Local SVG invitation preview artwork
├── _headers             # Cloudflare response headers
├── _redirects           # SPA fallback
├── robots.txt
└── sitemap.xml
```

## أوامر التحقق

```bash
npm run lint
npm run build
npm run dev
```

لتوجيه زر واتساب إلى رقم العمل الفعلي، عرّف `VITE_WHATSAPP_URL` في بيئة النشر. القيمة الافتراضية تفتح WhatsApp برسالة جاهزة دون رقم مضمّن.
