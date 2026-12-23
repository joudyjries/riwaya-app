# RIWAYA — Local D1 account schema

المخطط الموجود فعلياً بعد المرحلة الرابعة، وليس مخططاً افتراضياً لوحدات الأعمال. تدقيق البداية وجد قاعدة بلا جداول تطبيقية ولا migrations SQL؛ أضيفت وطُبقت محلياً `database/migrations/0001_local_accounts.sql`.

```mermaid
erDiagram
  users ||--o| customers : profile
  users ||--o{ sessions : owns
  users ||--o{ account_tokens : activates_or_resets
  users ||--o{ recovery_requests : requests
  customers ||--o{ invitations : owns
```

## users

| الحقل | الوصف |
| --- | --- |
| id | TEXT PK، معرّف مستقل |
| display_name | الاسم الكامل |
| email | اختياري، UNIQUE COLLATE NOCASE |
| phone | اختياري، UNIQUE، مطبع E.164 |
| password_hash | اختياري قبل التفعيل؛ ترميز PBKDF2 ذي إصدار وملح وتكلفة |
| role | admin أو customer |
| status | pending_activation / active / suspended / disabled |
| language | ar أو en |
| city | المدينة، افتراضياً نص فارغ |
| auth_version | إصدار الاعتماد لإبطال الجلسات والتحقق من التغييرات المتزامنة |
| last_login_at | وقت آخر دخول، أو NULL |
| created_at / updated_at | UTC ISO-8601 |

يوجد CHECK يتطلب email أو phone على الأقل. لا توجد كلمات مرور أو حسابات افتراضية. فريدة الاسم ليست شرطاً ولا تُستخدم لدمج الأشخاص.

## customers

`id` PK، `user_id` UNIQUE FK→users، `internal_notes`، created_at/updated_at. معلومات الإدارة لا تدخل DTO المستخدم العام. تُحفظ الدعوات عند تعليق الحساب ولا تُحذف معه تلقائياً؛ قيود العلاقات تمنع حذف ملف له دعوات.

## sessions

id، user_id FK، token_hash UNIQUE، auth_version، created_at، authenticated_at، last_used_at، expires_at، revoked_at.

`id` معرّف إدارة الجلسة؛ `token_hash` بصمة السر العشوائي المختلف الذي ينتقل في كوكي HttpOnly فقط. فهرس على user_id/revoked_at/expires_at. التحقق يشمل حالة المستخدم وإصدار الاعتماد والوقت والخمول الإداري.

## account_tokens

id، user_id FK، kind=activation/reset، token_hash UNIQUE، created_by FK→users، created_at، expires_at، consumed_at، revoked_at، consume_nonce.

فهرس user_id/kind/revoked_at. الاستهلاك مشروط بعدم الاستخدام/الإلغاء وبقاء الصلاحية وحالة الحساب، ثم تُكتب كلمة المرور وتُبطل الجلسات ضمن D1 batch واحد. consume_nonce يربط بقية الكتابات بطلب الاستهلاك الذي نجح تحديداً. الرموز الخام والروابط لا تُخزن.

## recovery_requests

id، user_id FK اختياري، identifier، status=pending/issued/closed، verified_by FK، verified_at، verification_note، verified_channel، created_at.

قد يكون user_id فارغاً لطلب لا يطابق حساباً؛ الاستجابة العامة تبقى نفسها. توثيق التحقق مخصص للإدارة، وإصدار الرابط يتم بعد تحقق بشري عبر وسيلة مسجلة. لا يوجد إرسال خارجي آلي.

## auth_rate_limits

bucket_key PK هو digest للمسار والمعرّف، window_start ثوانٍ، attempts عدد صحيح. UPSERT ذرّي يحسب المحاولات في نافذة محددة. لا تُخزن بصمة جهاز أو raw IP في هذا الجدول.

## invitations — ملكية فقط

id PK، customer_id FK→customers، title، slug UNIQUE اختياري، status، event_date اختياري، created_at/updated_at. فهرس customer_id/created_at.

هذا حد ملكية وبيانات تعريفية ضروري لمسارات الحساب الحقيقية. جداول الضيوف والردود والتهاني والتحليلات والطلبات والمدفوعات الكاملة ليست موجودة ضمن هذه migration، وربطها الحقيقي من أعمال المرحلة الخامسة. مخزن المتصفح التجريبي لا يُستورد تلقائياً لهذه الجداول.

## الحماية والتشغيل

- علاقات FK مفعلة. batch يضمن ذرّية العمليات المرتبطة دون حذف بيانات موجودة.
- triggers تمنع تعديل/حذف آخر مدير active بما يترك النظام بلا مدير فعّال.
- `d1_migrations` تديره Wrangler؛ لا تعدّل migration مسجلة. أي تغيير مقبل بملف مرقم جديد.
- القاعدة المحلية ومخزن الأدوات: `apps/api/.wrangler/state/v3`.
- `npm run auth:db:validate`: يتحقق من الجداول وFK، ويفحص integrity لملف SQLite المحلي للقراءة فقط لأن D1 API لا يسمح بهذا PRAGMA مباشرة.
- نتيجة التحقق المسجلة: integrity=ok، صفر مخالفات FK، و0001 مسجلة كمطبقة. لم تنفذ أوامر remote.

سياسات العمر والتنظيف والكوكي وكلمات المرور مفصلة في [AUTHENTICATION.md](AUTHENTICATION.md).
