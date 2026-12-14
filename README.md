# ورشة | Warsha

**ورشة** فهرس تطبيقات أندرويد يعرض الإصدارات وروابط التنزيل وصفحات التطبيقات. واجهته عربية RTL أولًا وتدعم الإنجليزية، ومبنية بملفات ويب ثابتة.

## المزايا

- قراءة قائمة التطبيقات المنشورة من Supabase أثناء البناء، مع ملف محلي احتياطي عند غياب الاتصال.
- روابط تنزيل مباشرة من إصدارات GitHub.
- واجهة سوداء وفضية متجاوبة مع الهاتف.
- تبديل العربية والإنجليزية مع حفظ الاختيار واتجاه مناسب لكل لغة.
- تنزيل مباشر وتفاصيل التطبيق من الصفحة الرئيسية.

## التشغيل والبناء

يتطلب المشروع Node.js 22.12 أو أحدث. ثبّت الاعتماديات وشغّل Astro:

```sh
npm ci
npm run dev
```

لإنشاء نسخة GitHub Pages والتحقق منها محليًا:

```sh
npm run build
npm run preview
```

الرابط المحلي: `http://127.0.0.1:4321/warsha/`. يقرأ البناء بيانات المشاريع المنشورة من جدول `public.projects` باستخدام `PUBLIC_SUPABASE_URL` و`PUBLIC_SUPABASE_ANON_KEY`، ويستخدم `src/data/projects.json` كنسخة احتياطية. انسخ `.env.example` إلى `.env` للتشغيل المحلي. يمرّر GitHub Actions متغيرات المستودع العامة بالاسمين نفسيهما إلى عملية البناء.

## English

**Warsha** is an Android app catalog for releases, downloads, and app details. It is an Arabic-first, bilingual static website with right-to-left Arabic and left-to-right English.

- Reads published projects from Supabase at build time, with bundled data as an offline fallback.
- Links directly to GitHub release downloads.
- Searchable, mobile-first black and silver interface.
- Language switching with the correct text direction.

## إعداد الباك إند

قراءة كتالوج المتجر تعتمد على جدول `public.projects`. إحصاءات المشاهدة والتنزيل ولوحة الإدارة تمر عبر عامل Cloudflare:

1. أنشئ مشروع Supabase مجانيًا، ثم شغّل `supabase/migrations/20261205000100_warsha_backend.sql` من SQL Editor أو عبر Supabase CLI.
2. من Authentication أنشئ مستخدم المشرف يدويًا، ثم عطّل تسجيل المستخدمين الجدد. أضف معرّف المستخدم الذي أنشأته إلى `public.admin_users` من SQL Editor. لا تنشئ حسابات عامة.
3. انشر العامل من جذر هذا المستودع باستخدام Wrangler: `npx wrangler deploy`.
4. أضف القيم المطلوبة للعامل تفاعليًا عبر `wrangler secret put`: `SUPABASE_URL` و`SUPABASE_ANON_KEY` و`SUPABASE_SERVICE_ROLE_KEY`. لا تحفظها في ملفات أو GitHub.
5. اضبط `ADMIN_ORIGIN` في `wrangler.toml` على عنوان Pages الخاص بالمستودع الإداري الخاص، ثم انشر العامل مجددًا.
6. اضبط `WARSHA_API_BASE` في `api-config.js` و`config.js` على عنوان العامل العام. عنوان API ليس سرًا؛ لا تضف إليه مفاتيح.
7. في Cloudflare Pages اربط المستودع الإداري الخاص. فعّل Access للموقع الإنتاجي ونطاق `pages.dev` وسياسات المعاينة، واجعل سياسة السماح مقتصرة على بريدك. لا تضف رابط لوحة الإدارة إلى الموقع أو المستودع العام.
8. شغّل اختبار RLS بـ`supabase test db` بعد تسجيل الدخول للمشروع. يجب أن تنجح اختبارات منع الإدراج والتعديل والحذف لغير الأدمن.

تفاصيل البنية وخطوات الإعداد كاملة في `BACKEND_SETUP.md`.

The site is built with Astro. Run `npm ci && npm run dev` for local development, or `npm run build && npm run preview` to preview the static GitHub Pages output. Set the two public Supabase variables in `.env` locally and as GitHub repository variables for deployments.
