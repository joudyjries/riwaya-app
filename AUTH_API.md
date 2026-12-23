# RIWAYA Authentication API

Base URL: `/api/v1`. الواجهة تستخدم نفس الأصل عبر Vite proxy. كل المسارات الخاصة تستمد الهوية من كوكي HttpOnly الموثقة على الخادم.

## الاستجابات

```json
{
  "success": true,
  "data": { "user": { "id": "opaque-id", "displayName": "اسم العميل", "role": "customer", "status": "active" }, "csrfToken": "session-bound-csrf-value" },
  "meta": { "requestId": "request-id", "apiVersion": "v1" }
}
```

المثال مختصر؛ AuthUser يعيد أيضاً email/phone/language/customerId/city/lastLoginAt/createdAt. `csrfToken` ليس سر الجلسة. لا تعود password_hash أو token_hash أو سر كوكي الجلسة في JSON.

```json
{ "success": false, "error": { "code": "LOGIN_INVALID", "message": "The sign-in details are incorrect or the account is unavailable." }, "meta": { "requestId": "request-id", "apiVersion": "v1" } }
```

لكل POST/PATCH/DELETE: Origin موثوق، `Content-Type: application/json`، جسم JSON لا يتجاوز 32KB، و`X-Riwaya-CSRF`. القيمة `1` للمسارات العامة الخمسة أدناه؛ لبقية التغييرات القيمة التي أعادها `/auth/me` أو الدخول، مع الكوكي.

## المسارات العامة والمصادقة

| Method | Path | JSON | الصلاحية | النجاح |
| --- | --- | --- | --- | --- |
| POST | `/auth/login` | identifier, password, remember? | عام؛ CSRF=1 | 200، user وcsrfToken وكوكي جديدة |
| GET | `/auth/me` | — | جلسة فعّالة | 200، user وcsrfToken |
| POST | `/auth/logout` | {} | جلسة فعّالة | 200، إبطال الحالية وحذف الكوكي |
| POST | `/auth/logout-all` | {} | جلسة فعّالة | 200، إبطال جميع جلسات المستخدم |
| POST | `/auth/reauthenticate` | password | جلسة فعّالة | 200، جلسة مدورة وuser وcsrfToken |
| GET | `/auth/sessions` | — | جلسة فعّالة | 200، sessions[] دون أسرار |
| DELETE | `/auth/sessions/:id` | {} | مالك الجلسة | 200، revoked وcurrent |
| POST | `/auth/activate` | token, password | عام؛ CSRF=1 | 200، completed وnext=/login |
| POST | `/auth/token-status` | token, kind: activation/reset | عام؛ CSRF=1؛ لا يستهلك الرمز | 200، valid=true |
| POST | `/auth/forgot-password` | identifier | عام؛ CSRF=1 | 202، requested=true وdelivery=administrator_assisted |
| POST | `/auth/reset-password` | token, password | عام؛ CSRF=1 | 200، completed وnext=/login |
| POST | `/auth/change-password` | currentPassword, password | جلسة وتوثيق حديث | 200، جلسة جديدة وuser وcsrfToken |

معرّف الدخول بريد مطبع lowercase أو هاتف E.164. تُقبل الصيغ السورية `09…` و`+9639…` و`009639…` والأرقام العربية الصحيحة، وتوحدها `libphonenumber-js/max`. لا تستخدم الأسماء كمفاتيح فريدة.

الرموز أسرار hex بطول 64 محرفاً، تؤخذ من fragment وتُرسل في جسم POST، ولا تُستهلك بطلب GET. صلاحية التفعيل الافتراضية 24 ساعة والاستعادة 30 دقيقة.

## إدارة العملاء

جميع هذه المسارات تتطلب دور admin؛ جميع التغييرات تتطلب توثيقاً حديثاً، وإلا `RECENT_AUTH_REQUIRED`. لا يوجد مسار عام لإنشاء مدير أو إسناد دور من الواجهة.

| Method | Path | JSON | النجاح |
| --- | --- | --- | --- |
| GET | `/admin/customers` | — | 200، customers[]؛ حتى 500 من أحدث الحسابات |
| POST | `/admin/customers` | CustomerInput | 201، customer وlink وexpiresAt؛ يعرض الرابط مرة واحدة |
| GET | `/admin/customers/:id` | — | 200، customer: user وinternalNotes وinvitations[] |
| PATCH | `/admin/customers/:id` | CustomerInput | 200، customer وactivationRequired |
| POST | `/admin/customers/:id/activation-link` | {} | 200، link وexpiresAt؛ الحساب pending_activation فقط |
| POST | `/admin/customers/:id/reset-link` | VerificationInput | 200، link وexpiresAt؛ الحساب active فقط |
| POST | `/admin/customers/:id/suspend` | reason | 200، customer |
| POST | `/admin/customers/:id/disable` | reason | 200، customer |
| POST | `/admin/customers/:id/reactivate` | reason | 200، customer؛ suspended/disabled فقط |
| POST | `/admin/customers/:id/revoke-sessions` | reason | 200، customer |
| GET | `/admin/recovery-requests` | — | 200، requests[]؛ أحدث 200 طلب |

هذه حدود عرض محلية معلنة، وليست API ترقيم صفحات مكتملة للعمليات الكبيرة.

`CustomerInput`:

```json
{ "displayName": "اسم العميل", "email": "customer@example.test", "phone": "", "language": "ar", "city": "دمشق", "internalNotes": "ملاحظة للإدارة" }
```

الاسم مطلوب، ومعه بريد أو هاتف صالح على الأقل. لا يقبل المخطط role/status/userId/customerId. الحقول الزائدة مرفوضة. changing contacts يطلب تفعيلها من جديد ويوقف الاعتمادات السابقة؛ لا يرفع حالة الإيقاف تلقائياً.

`VerificationInput`:

```json
{ "verificationNote": "وصف التحقق البشري عبر وسيلة التواصل المسجلة", "verifiedChannel": "email", "verifiedContact": "customer@example.test", "recoveryRequestId": "optional-matching-request-id" }
```

يجب أن تطابق وسيلة التواصل قيمة مسجلة بالحساب. لا يكفي طلب الاستعادة كدليل هوية، ولا يحصل أي إرسال آلي. إذا أُرسل recoveryRequestId فيجب أن يكون طلباً معلقاً يخص المستخدم نفسه.

## ملكية الدعوات

| Method | Path | الصلاحية | النجاح |
| --- | --- | --- | --- |
| GET | `/customer/invitations` | customer فعّال | 200، invitations[] الخاصة بالعميل الموثق |
| GET | `/customer/invitations/:id` | customer مالك | 200، invitation؛ 404 للغائب أو غير المملوك |

الحقول الحالية للملكية: id/customerId/title/slug/status/eventDate/createdAt. لا توجد حالياً endpoints أعمال RSVP أو guestbook أو analytics ضمن المرحلة الرابعة.

## الأخطاء

| HTTP | أهم الرموز |
| --- | --- |
| 400 | TOKEN_INVALID |
| 401 | LOGIN_INVALID، AUTHENTICATION_REQUIRED |
| 403 | FORBIDDEN، ORIGIN_REJECTED، CSRF_REJECTED، RECENT_AUTH_REQUIRED، ACCOUNT_UNAVAILABLE |
| 404 | NOT_FOUND؛ يشمل موارد المستخدمين الآخرين |
| 409 | IDENTIFIER_EXISTS، TOKEN_USED، ACCOUNT_CHANGED، ACCOUNT_UNAVAILABLE بحسب العملية |
| 410 | TOKEN_EXPIRED |
| 413 | BODY_TOO_LARGE |
| 415 | CONTENT_TYPE_REQUIRED |
| 422 | VALIDATION_ERROR، IDENTIFIER_INVALID، PASSWORD_POLICY، PASSWORD_WEAK، IDENTITY_VERIFICATION_REQUIRED |
| 429 | RATE_LIMITED مع Retry-After |
| 503 | DATABASE_UNAVAILABLE، AUTH_CONFIG، PASSWORD_PROVIDER_UNAVAILABLE |

الحالات غير المتوقعة تعيد INTERNAL_ERROR عاماً وrequest ID. تعالج الواجهة فشل الشبكة بصورة مختلفة عن 401. مسارات health/version/ready القديمة باقية باتفاقيتها السابقة.
