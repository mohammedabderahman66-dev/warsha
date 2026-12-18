# ورشة

متجر تطبيقات أندرويد بواجهة عربية. يعرض التطبيقات ويتيح تنزيل ملفات APK، ويحفظ المفضلة وسجل التنزيل على الجهاز. التقييمات والتعليقات تتطلب تسجيل الدخول.

الموقع: https://mohammedabderahman66-dev.github.io/warsha/

## التشغيل

يلزم Node.js 22.12 أو أحدث.

```sh
npm ci
npm run dev
npm run build
```

## البيانات

التطبيقات تُقرأ من جدول `projects` في Supabase، وعند تعذر الاتصال يُستخدم `src/data/projects.json`. التصنيف (`games` أو `apps` أو `tools`) يُقرأ من هذا الملف، والافتراضي `tools`.

المتغيران `PUBLIC_SUPABASE_URL` و`PUBLIC_SUPABASE_ANON_KEY` اختياريان، ولهما قيم افتراضية في `src/lib/supabase.js`. المفتاح عام، والصلاحيات تضبطها سياسات RLS.

## الملفات

- `src/data/copy.js`: كل نصوص الواجهة.
- `src/scripts/store.js`: الشاشات والتنقل.
- `src/scripts/store/`: البيانات المحلية والأيقونات.
- `src/styles/store.css`: التنسيق.
- `src/pages/admin/`: صفحة الإدارة.
- `supabase/`: الجداول والسياسات والاختبارات.
