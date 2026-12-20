# RIWAYA Template Integration

هذا المستند يشرح طريقة ربط قالب دعوة مستقل بمحرك الدعوات المركزي في رِواية. القوالب الداخلية التسعة المسجلة حالياً تستخدم `internal.adapter`، بينما القوالب الخارجية تمر عبر `external.adapter` ولا تُفترض قابليتها لاستقبال التخصيصات داخل iframe.

## 1. عقد الـAdapter

يجب أن يعرّف كل قالب Adapter يحقق الواجهة التالية:

```ts
interface CentralTemplateAdapter {
  id: string
  version: string
  kind: 'internal' | 'external'
  getConfiguration(template: InvitationTemplate): TemplateConfiguration
  getVisualTokens(template: InvitationTemplate): InvitationVisualTokens
  supports(feature: string): boolean
}
```

`version` جزء من سجل الدعوة المنشورة. عند إصدار نسخة جديدة من القالب لا تُعاد كتابة الدعوات القديمة تلقائياً؛ يحتفظ كل Render Context بإصدار القالب الذي أنشئت به الدعوة.

## 2. تسجيل قالب داخلي

1. أضف القالب إلى `templateCatalog` مع `id` و`demoUrl` إن وجدت معاينة حقيقية.
2. أضف `id` إلى `invitationTemplateRegistry` في `src/features/invitations/registry.ts`.
3. أضف قواعد الألوان والخطوط والهوية في Adapter القالب، مع إبقاء الأقسام المشتركة بلا افتراضات بصرية قسرية.
4. حدّد المميزات المدعومة عبر `supports` و`TemplateConfiguration`.
5. أنشئ اختباراً لدعوة من نوع المناسبة المرتبط بالقالب قبل نشره.

يُحمّل الـAdapter عبر `import()` عند طلب الدعوة فقط، لذلك لا تدخل حزم الإدارة في مسار الدعوة الأولي.

## 3. ربط مشروع خارجي

القالب الخارجي لا يحتاج إلى نقل مشروعه إلى هذا المستودع. يجب أن يوفّر endpoint أو JavaScript bridge يستقبل Render Context موحداً:

```json
{
  "invitationId": "central-noor-wedding",
  "templateVersion": "1.0.0",
  "language": "ar",
  "event": {
    "title": { "ar": "...", "en": "..." },
    "date": "2027-09-12",
    "time": "20:00",
    "venue": { "ar": "...", "en": "..." }
  },
  "guest": {
    "name": "Guest name",
    "plusOneAllowed": 1
  },
  "features": ["rsvp", "countdown", "location_map"]
}
```

عند عدم توفر bridge لتلقي التخصيصات، استخدم `kind: 'external'` مع عرض الوسائط وفتح `demoUrl` في تبويب مستقل. لا تعرض المعاينة الخارجية كـLive Preview ولا تدّعي نجاح RSVP داخل المشروع الخارجي.

## 4. API Contracts المطلوبة

العقود مشتركة في `src/types/invitation-engine.ts`، والخدمة التجريبية في `src/services/invitation-engine.service.ts`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/invitations/:slug` | جلب الدعوة العامة والتحقق من دورة حياتها |
| `GET` | `/api/invitations/:slug/guest/:token` | التحقق من الرابط الشخصي وإرجاع بيانات الضيف المسموح بها فقط |
| `POST` | `/api/invitations/:id/rsvp` | إرسال أو تحديث RSVP بعد التحقق من الصلاحيات والحدود |
| `POST` | `/api/invitations/:id/guestbook` | إرسال تهنئة مع خيار الخاص والمراجعة |
| `GET` | `/api/invitations/:id/guestbook` | جلب الرسائل المعتمدة فقط للعرض العام |
| `POST` | `/api/invitations/:id/check-in` | تسجيل حضور QR أو التسجيل اليدوي ومنع التكرار ذرياً |
| `POST` | `/api/invitations/:id/visits` | تسجيل زيارة مجهولة مع deduplication يحترم الخصوصية |
| `GET` | `/api/invitations/:id/media` | جلب الصور والفيديو والموسيقى المسموح بها |
| `GET` | `/api/invitations/:id/access` | التحقق من النشر والانتهاء والحماية بكلمة مرور |

في Cloudflare Workers/Hono يجب نقل التحقق من Zod، وRate Limiting، وTurnstile، وAuthorization إلى الخادم. التخزين المحلي في هذه المرحلة ليس حماية إنتاجية ولا مصدراً موثوقاً بين الأجهزة.

## 5. إرسال البيانات من القالب الخارجي

يفضل استخدام `postMessage` مع origin محدد أو endpoint HTTPS بدلاً من تمرير بيانات الضيوف في query string. أي event صادر من القالب يجب أن يحتوي على `invitationId` و`requestId` و`type`، مثل:

```json
{
  "type": "rsvp.submit",
  "requestId": "req_123",
  "invitationId": "central-noor-wedding",
  "payload": {
    "response": "attending",
    "companionCount": 1,
    "companionNames": ["..."]
  }
}
```

لا يعتبر القالب العملية ناجحة قبل استلام استجابة الخادم `2xx` تحتوي على `saved: true`. حالات `401`, `409`, `422`, و`429` يجب أن تظهر للمستخدم برسالة قابلة للفهم دون كشف بيانات داخلية.
