# Local D1 migrations

`0001_local_accounts.sql` تنشئ users/customers/sessions/account_tokens/recovery_requests/auth_rate_limits/invitations، مع المفاتيح والفهارس وحماية آخر مدير فعّال.

طُبّقت محلياً في المرحلة الرابعة. لا تعدّل ملفاً مسجلاً في d1_migrations؛ أضف ملفاً مرقماً جديداً لأي تغيير لاحق. لا تنشئ هذه الملفات موارد Cloudflare بعيدة، ولا تحتوي مستخدمين أو كلمات مرور أو بيانات اختبار افتراضية.
