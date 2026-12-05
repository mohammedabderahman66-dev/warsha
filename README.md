# ورشة | Warsha

**ورشة** صفحة ويب عربية تعرض تطبيقات أندرويد وروابط تنزيلها ومعلومات الإصدار. الواجهة مبنية بملفات ويب ثابتة وتدعم اتجاه RTL.

## المزايا

- عرض التطبيقات وإصداراتها من ملف بيانات.
- روابط تنزيل مباشرة من إصدارات GitHub.
- واجهة عربية متجاوبة مع الوضع الفاتح والداكن.

## التشغيل محلياً

يمكن فتح `index.html` مباشرة في المتصفح أو تشغيل خادم ملفات ثابتة من جذر المستودع:

```sh
python3 -m http.server 8000
```

ثم افتح `http://localhost:8000`.

## English

**Warsha** is an Arabic web page for presenting Android apps, release information, and download links. It uses static web files and supports right-to-left layout.

- Lists apps and release details from a data file.
- Links directly to GitHub release downloads.
- Responsive interface with light and dark themes.

## إعداد الباك إند

تظل `apps.json` نسخة القراءة الاحتياطية. لإظهار البيانات الحية وإحصاءات المشاهدة والتنزيل:

1. أنشئ مشروع Supabase مجانيًا، ثم شغّل `supabase/migrations/20261205000100_warsha_backend.sql` من SQL Editor أو عبر Supabase CLI.
2. من Authentication أنشئ مستخدم المشرف يدويًا، ثم عطّل تسجيل المستخدمين الجدد. أضف معرّف المستخدم الذي أنشأته إلى `public.admin_users` من SQL Editor. لا تنشئ حسابات عامة.
3. انشر العامل من جذر هذا المستودع باستخدام Wrangler: `npx wrangler deploy`.
4. أضف القيم المطلوبة للعامل تفاعليًا عبر `wrangler secret put`: `SUPABASE_URL` و`SUPABASE_ANON_KEY` و`SUPABASE_SERVICE_ROLE_KEY`. لا تحفظها في ملفات أو GitHub.
5. اضبط `ADMIN_ORIGIN` في `wrangler.toml` على عنوان Pages الخاص بالمستودع الإداري الخاص، ثم انشر العامل مجددًا.
6. اضبط `WARSHA_API_BASE` في `api-config.js` و`config.js` على عنوان العامل العام. عنوان API ليس سرًا؛ لا تضف إليه مفاتيح.
7. في Cloudflare Pages اربط المستودع الإداري الخاص. فعّل Access للموقع الإنتاجي ونطاق `pages.dev` وسياسات المعاينة، واجعل سياسة السماح مقتصرة على بريدك. لا تضف رابط لوحة الإدارة إلى الموقع أو المستودع العام.
8. شغّل اختبار RLS بـ`supabase test db` بعد تسجيل الدخول للمشروع. يجب أن تنجح اختبارات منع الإدراج والتعديل والحذف لغير الأدمن.

تفاصيل البنية وخطوات الإعداد كاملة في `BACKEND_SETUP.md`.

Run locally with `python3 -m http.server 8000` from the repository root, then open `http://localhost:8000`.
