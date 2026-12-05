# إعداد خدمات ورشة

يبقى الموقع العام على GitHub Pages ويقرأ `apps.json` عند تعذر API. عند ضبط `api-config.js` يقرأ المشاريع المنشورة وإحصاءاتها من API Worker. العامل هو الوسيط الوحيد إلى Supabase؛ مفتاح الخدمة لا يصل إلى المتصفح.

## Supabase

1. أنشئ مشروعًا جديدًا من الخطة المجانية.
2. شغّل ملف `supabase/migrations/20261205000100_warsha_backend.sql` عبر SQL Editor أو `supabase db push`.
3. أنشئ مستخدمًا واحدًا من Authentication → Users (إضافة مستخدم يدويًا)، ثم أوقف `Allow new users to sign up` من Authentication → Settings. سجّل UUID لهذا المستخدم فقط في قائمة الأدمن:

   ```sql
   insert into public.admin_users(user_id) values ('UUID-OF-THE-ADMIN');
   ```

4. احتفظ بقيم المشروع خارج الملفات. سيطلب Wrangler إدخالها تفاعليًا:

   ```sh
   wrangler secret put SUPABASE_URL
   wrangler secret put SUPABASE_ANON_KEY
   wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   ```

5. لا تمنح الخدمة أي مستخدم إضافي في `admin_users`. أعد تشغيل ملف migration إن لزم؛ أوامر السياسات والـbucket قابلة لإعادة التطبيق.

الجداول: `projects`, `project_stats`, `admin_users`. تسمح سياسات RLS بقراءة المشاريع المنشورة وإحصاءاتها فقط، وتمنع الكتابة من المستخدمين غير الإداريين. دالة الزيادة لا تقبل إلا `view` أو `download` وتتحقق من أن المشروع منشور. ملفات bucket `warsha-assets` عامة القراءة، والكتابة محصورة بالأدمن. مفتاح الخدمة يبقى في Cloudflare Worker.

## Cloudflare Worker

من جذر المستودع:

```sh
npx wrangler login
wrangler secret put SUPABASE_URL
wrangler secret put SUPABASE_ANON_KEY
wrangler secret put SUPABASE_SERVICE_ROLE_KEY
wrangler deploy
```

ضع عنوان موقع Pages الإداري في `ADMIN_ORIGIN` داخل `wrangler.toml` قبل النشر. `PUBLIC_ORIGIN` مضبوط أصلًا على نطاق الموقع العام. عنوان العامل الذي يظهر بعد النشر ليس سرًا؛ ضعه في `api-config.js` بالموقع العام وفي `config.js` بالمستودع الإداري. لا تضف مفاتيح Supabase إلى هذين الملفين.

يطبق العامل حدًا تقريبيًا لكل عنوان IP على مسارات العدادات (30 طلبًا/دقيقة لكل مشروع ومؤشر) وتسجيل الدخول (5 طلبات/دقيقة). حدود Cloudflare موزعة حسب مركز البيانات وقد تتجاوز الحد مؤقتًا؛ لا تسجّل أجسام طلبات تسجيل الدخول أو ترويسات التفويض.

## لوحة الإدارة الخاصة

المجلد `warsha-admin` مشروع ثابت مستقل. ارفعه إلى مستودع GitHub خاص باسم `warsha-admin`، ثم اربطه بمشروع Cloudflare Pages بلا أمر بناء ومجلد خرج `.`. لا تضع رابط اللوحة في أي صفحة أو ملف عام.

يجب وضع Cloudflare Access أمام عنوان Pages الإنتاجي. في Pages فعّل Access للمعاينات، ثم في Access أنشئ تطبيق Self-hosted لعنوان `warsha-admin.pages.dev` بسياسة Allow لبريد مالك الحساب فقط. أزل اسم النطاق البديل `*` من تطبيق Pages إذا ظهر. أعد تفعيل سياسة المعاينات بعد تقييد النطاق الأساسي. راجع أيضًا أن `pages.dev` لا يزال يمر عبر Access، إذ حماية روابط المعاينة وحدها لا تحمي النطاق الأساسي.

صفحة الإدارة تطلب كلمة مرور Supabase، لكنها لا تعرض التسجيل أو إنشاء الحسابات. العامل يتحقق من هوية المستخدم وجدول `admin_users` قبل كل قراءة إدارية أو رفع أو حفظ. لا تستخدم مفتاح الخدمة في واجهة المتصفح.

## التحقق الأمني

```sh
supabase test db
```

اختبارات `supabase/tests/rls.test.sql` تتحقق من منع الإدراج للزائر وللمستخدم المسجل غير الإداري، ومن منع التعديل والحذف لغير الأدمن. تشغيلها على نسخة Supabase فعلية ضروري قبل إدخال بيانات حقيقية. لا يمكن إثبات إعدادات المشروع المستضاف قبل إنشاء المشروع وتطبيق الـmigration.
