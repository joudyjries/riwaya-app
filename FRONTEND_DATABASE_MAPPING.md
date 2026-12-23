# RIWAYA — Frontend / D1 mapping

هذا الربط يخص الحسابات الحقيقية في المرحلة الرابعة. الاسم أو الدور أو customerId الموجود سابقاً في localStorage ليس مصدراً للهوية.

| الواجهة | API | المصدر الفعلي | قيد الصلاحية |
| --- | --- | --- | --- |
| LoginFormPage | POST auth/login | users + sessions | كلمة مرور صحيحة، حالة active، حدود محاولات |
| حراس React | GET auth/me | sessions JOIN users LEFT JOIN customers | سر كوكي صالح، حالة وإصدار وعمر جلسة |
| اسم المستخدم والقائمة | GET auth/me | users + customers | المستخدم الموثق نفسه |
| التفعيل | POST auth/token-status ثم auth/activate | account_tokens + users + sessions | رمز صالح غير مستخدم، pending_activation |
| ForgotPasswordPage | POST auth/forgot-password | recovery_requests | رد عام دون كشف وجود الحساب |
| ResetPasswordPage | POST auth/reset-password | account_tokens + users + sessions | رمز صالح، active؛ إبطال الجلسات السابقة |
| AccountSecurity | auth/me، auth/sessions، auth/change-password | users + sessions | الحساب نفسه، مع التوثيق الحالي للتغييرات |
| AccountCustomersPage | admin/customers | users + customers | admin؛ التغييرات بتوثيق حديث |
| بيانات عميل للإدارة | GET admin/customers/:id | users + customers + invitations | admin؛ لا تعاد أي بصمات أو كلمات مرور |
| روابط الحساب | activation-link/reset-link | account_tokens + recovery_requests | admin؛ رابط مرة واحدة والتحقق البشري للاستعادة |
| حالات الحساب | suspend/disable/reactivate | users + sessions + account_tokens | admin؛ لا تعديل أدوار من الواجهة |
| RealCustomerWorkspace | customer/invitations | invitations scoped by customer_id | customerId من الجلسة لا من params/body |
| دعوة محددة للعميل | customer/invitations/:id | invitations WHERE id AND customer_id | 404 للغائب أو غير المملوك |

## فصل البيانات الحقيقية والتجريبية

- `src/features/auth/auth-api.ts` هو حد HTTP للحسابات. `auth-hooks.ts` يدير كاش الهوية والمزامنة دون حفظ أسرار بالمتصفح.
- `CustomerAccountLayout` يختار المساحة الحقيقية بعد التحقق. تحميل CustomerLayout التجريبي وصفحاته مؤجل حتى عرضه فعلياً.
- الحساب الحقيقي لا يقرأ selected demo customer ولا يدمج IDs تجريبية مع IDs D1. تحقق المتصفح من عدم إنشاء مخزن seed اللوحة عند فتح عميل حقيقي جديد.
- RSVP والتهاني والإحصاءات والإشعارات الحقيقية غير موصولة في هذه المرحلة؛ تعرض الواجهة رسالة واضحة بدلاً من أرقام seed.
- نسخة المرحلة الثانية قائمة على `invitation-data.store` ومستودع v2 محلي و`customer-dashboard.gateway`. لا تصل هذه البيانات إلى D1 ولا تتزامن بين الأجهزة.
- تفعيل وضع dev وحده لا يفتح العرض التجريبي للعميل؛ يلزم اختياره من صفحة الدخول دون هوية حقيقية. الإنتاج يستبعد هذه الإمكانية.
- وحدات الإدارة غير الموصولة تعرض حالة صريحة. يمكن إظهار نسختها التجريبية القديمة في dev فقط مع متغير مخصص و`?demo=1`، خلف تسجيل مدير حقيقي.

## التوسعة التالية

المرحلة الخامسة تحتاج مخطط الأعمال الكامل ومستودعاته، ومسارات owned invitations/guests/RSVP/messages/analytics/notifications، ثم adapters إلى TanStack Query. وسطاء الدور والجلسة وقيد الملكية في المرحلة الرابعة يصلحون أساساً لذلك. لا يُعد وجود جدول invitations التعريفي دليلاً على اكتمال تخزين تصميم الدعوة أو الردود.
