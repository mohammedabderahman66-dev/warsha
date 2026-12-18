# إعداد Supabase

1. شغّل ملفات `supabase/migrations` بالترتيب.
2. من Authentication فعّل Google وGitHub، وأضف `https://mohammedabderahman66-dev.github.io/warsha/**` إلى Redirect URLs.
3. بعد أول دخول لك أضف معرّفك مشرفًا:

```sql
insert into public.admin_users(user_id) values ('UUID');
```

التعليقات الجديدة تبقى `pending` إلى أن يغيّرها المشرف إلى `approved`. الحد لكل مستخدم: تعليق في الدقيقة لكل تطبيق و20 في اليوم.

الاختبارات: `supabase test db`.
