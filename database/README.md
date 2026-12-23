# RIWAYA Database

تحتوي هذه المساحة حالياً migration الحسابات المحلية وملكية الدعوات `0001_local_accounts.sql`. عند تدقيق المرحلة الرابعة لم تكن migrations المرحلة الثالثة أو جداول الأعمال موجودة، لذلك أضيف الحد الضروري للمصادقة فقط دون استيراد بيانات المتصفح التجريبية.

المسار المستخدم من Wrangler هو `database/migrations`.

التطبيق: `npm run db:migrate:local`. الفحص: `npm run auth:db:validate`. الأدوات والـ Worker يستخدمون `apps/api/.wrangler/state/v3` نفسها. لا تستخدم أوامر remote لهذه المرحلة.

تفاصيل الجداول في [DATABASE_SCHEMA.md](../DATABASE_SCHEMA.md)، والتشغيل في [AUTH_LOCAL_SETUP.md](../AUTH_LOCAL_SETUP.md). مخطط الضيوف والردود والتهاني والإحصاءات وبقية الأعمال الحقيقي مؤجل للمرحلة الخامسة.
