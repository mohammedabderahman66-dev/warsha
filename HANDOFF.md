# HANDOFF — إعادة تصميم ورشة (ui-redesign)

ملف تسليم بين جلسات Claude. اقرأه كاملًا قبل أي عمل، وحدّثه وارفعه بعد كل خطوة.

## الهدف
إعادة بناء واجهة موقع ورشة (متجر عربي لتطبيقات أندرويد) حسب مواصفة المستخدم (محمد). المواصفة على Google Drive:
`warsha_spec.md` (المرجع الأول) و`warsha_all_screens_nav.png` (OCR نصي فقط عبر Drive connector). عند التعارض تُعتمد المواصفة.
المستخدم يتكلم بالعربية ويريد الردود بالعربية، ومخرجات كاملة بلا شرح زائد.

## القواعد
- العمل على هذا الفرع فقط، ولا رفع إلى main. في النهاية افتح Pull Request.
- المؤلف في git: Mohamed Abderahman <mohammedabderahman66@gmail.com> (المستخدم وحده).
- التوكن يطلبه المستخدم في الرسالة. لا تكتبه في أي ملف. استخدم `x-access-token` في عنوان remote داخل الجلسة فقط.
- لا تحذف: src/pages/admin، src/worker.js، supabase/. لا تغيّر قاعدة البيانات الحية دون موافقة المستخدم.
- ابقَ مقتصدًا في التوكن: لا تقرأ ملفات كبيرة بلا حاجة.

## تقنية المشروع
Astro 7 ثابت، base=/warsha، نشر GitHub Pages (main و redesign). البيانات: Supabase REST (src/lib/supabase.js، مفتاح publishable مسموح) مع بديل src/data/projects.json.
اختبار: `npm ci && npm run build`. Playwright + chromium جاهزان في البيئة (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers). من sandbox لا يصل الاتصال إلى Supabase ولا GitHub Pages (محجوب)، فاختبر بالبديل المحلي أو بتعطيل الشبكة.

## نتائج الفحص (لم يُعدَّل شيء بعد)
- القاعدة الحية (tswumyjonfezqbajozke): projects(2) project_stats(2) admin_users(0!) profiles ratings comments promo_sources/promo_codes/promo_config (لا تلمس promo_*). تحذير وحيد: pg_net في public.
- migrations المستودع تنشئ admin_users/projects/project_stats فقط. الكود يستخدم أيضًا profiles/ratings/comments وview اسمه project_rating (غير موثّق في المستودع).
- admin_users فارغ فلا أحد يدخل لوحة الإدارة. public/api-config.js فيه WARSHA_API_BASE فارغ (Worker غير مربوط).
- أعمدة projects: id,name,package_name,version,version_code,size_bytes,apk_url,accent,icon_url,page_url,description,changelog,is_published,created_at,updated_at. لا يوجد category.

## قرارات التصميم المتفق عليها
- جوال أولًا، RTL، خلفية #0B0B0B، بطاقات #161616 بحد رفيع، لون مميز #FF8A1F. شريط سفلي بخمسة عناصر (الرئيسية، التصنيفات، البحث، تحميلاتي، الإعدادات)، يختفي في البداية والختام.
- صفحة واحدة بتنقل hash: #/ #/categories #/search #/app/ID #/downloads #/favorites #/notifications #/settings #/appearance #/about. app/?id=ID القديم يحوّل إلى الجديد. لوحة /admin تبقى كما هي.
- بيانات المواصفة (+1200، 4.7، +1B...) تجريبية: لا تُعرض. اعرض حقيقيًا فقط. التصنيفات: games/apps/tools بحقل category في projects.json، والعدد حقيقي.
- المفضلة: localStorage. تحميلاتي: سجل محلي بلا شريط تقدم مزيّف. الإشعارات: مشتقة من updated_at. الإعدادات: صفوف تعمل فعلًا (المظهر داكن/فاتح/تلقائي، حول ورشة، مساعدة، مسح البيانات).
- الواجهة عربية فقط (يُحذف زر English وسمات data-en). تبويب "مراجعات" في التفاصيل ينقل منطق التقييم والتعليقات وتسجيل الدخول من src/scripts/app-detail.js.
- شعار Google Play في البانر يُستبدل بشعار ورشة. لا إطار هاتف ولا 9:41.
- النصوص: عربية بسيطة طبيعية، كلها في src/data/copy.js. ممنوع: الأول، أفضل، بجودة عالية، تجربة مميزة، عالم، بين يديك، اكتشف، رحلة، أي ادعاء بلا دليل. مثال: "متجر عربي لتطبيقات أندرويد".

## الخطوات (حدّث الحالة)
- [x] 1. بيانات: category في projects.json + src/data/copy.js
- [x] 2. store.css (متغيرات الثيمين، الشريط السفلي، البطاقات)
- [x] 3. index.astro (الهيكل: splash، حاوية، الشريط) + app/index.astro تحويل
- [ ] 4. store.js: الراوتر + الرئيسية + التصنيفات + البحث
- [ ] 5. store.js: التفاصيل (3 تبويبات + مراجعات)
- [ ] 6. store.js: تحميلاتي + المفضلة + الإشعارات + الإعدادات + المظهر + حول + الختام
- [ ] 7. اختبار Playwright 390x844 لكل الشاشات + build + صور في docs/screenshots/
- [ ] 8. تحديث README/CHANGELOG، دفع، فتح PR، تقرير للمستخدم

## ملاحظات الجلسات
(أضف سطرًا بعد كل خطوة: ما تم، ما تبقى، أي مشكلة)

- الخطوة 1 تمت: category=tools في projects.json، وsrc/data/copy.js فيه كل النصوص (دوال مثل copy.categories.count و copy.time.* موجودة). يجب أن يستخدم store.js هذه المفاتيح حرفيًا.
- الخطوة 2 تمت: src/styles/store.css جاهز. الأصناف: .app .screen(.no-nav) .topbar(.home-bar) .iconbtn(.back,.is-on) .logo .splash .closing .banner .glow-lines .btn(.btn-primary,.btn-block,.btn-text,.btn-danger) .section-head .stack .card .cat-grid .cat-tile .cat-row .chips .chip[aria-pressed] .app-row(.main) .app-icon(.lg) .app-text .app-name .app-sub .row-btn(.is-on,.danger) .tiles .tile .searchbox .tag-list .tag .detail-head .facts .tabs .tab[aria-selected] .prose .steps .info-list .stars .star(.is-on) .rating-big .comment textarea .status(.err,.ok) .install-bar .list .list-item[aria-checked] .radio .about-box .empty .notif .dot .skeleton .nav a[aria-current=page] .sheet-wrap .sheet .toast. الثيم عبر html[data-theme=dark|light] أو بدونه (تلقائي).
- الخطوة 3 تمت: index.astro فيه #splash و#view (main) و#nav (hidden حتى يفعّله الراوتر) و#overlay و#toast، ويستورد ../scripts/store.js (غير موجود بعد: الخطوة 4). الثيم المحفوظ في localStorage بالمفتاح warsha:theme (dark|light، والتلقائي = حذف المفتاح). app/index.astro يحوّل إلى #/app/ID. أيقونة الشعار: مسار SVG 'M5 7l3.5 11L12 11l3.5 7L19 7' في viewBox 24.

## تقسيم العمل (قرار المستخدم الأخير)
- **كلود الفرونت إند** (جلسة أخرى): الخطوات 4 إلى 8 أعلاه. لم يُكتب src/scripts/store.js ولا أي ملف تحت src/scripts/store/ بعد.
- **كلود الباك إند** (هذه الجلسة): انظر قسم "الباك إند" في آخر الملف. لا يلمس أي ملف في src/pages أو src/styles أو src/scripts.
- كل جلسة تحدّث قسمها فقط، وتعمل `git pull --rebase` قبل الدفع لتجنب التعارض.

## ملاحظات للفرونت إند (تعلمتها من الكود القديم)
- استعلام المشاريع الحي: `publicQuery('projects', { select:'id,name,version,version_code,size_bytes,apk_url,accent,icon_url,description,changelog,updated_at', is_published:'eq.true', order:'updated_at.desc' })`، والتقييمات: `publicQuery('project_rating', { select:'project_id,average,total' })` (view). كلاهما من src/lib/supabase.js (publicQuery, getSupabaseClient, safeImageUrl).
- لا يوجد عمود category في القاعدة الحية. اجلب category من src/data/projects.json بمطابقة id=slug، والافتراضي tools.
- شكل projects.json (احتياطي دون اتصال) مختلف عن القاعدة: {slug,name,category,accent,icon:'/icons/x.png',shortDescription,longDescription,releases:[{version,sizeMb,date,apkUrl,notes,minAndroid}]}. حوّله: id=slug، version=releases[0].version، size_bytes=sizeMb*1048576، apk_url=apkUrl، icon_url=BASE+'icons/..'، description=longDescription، updated_at=date، changelog=notes.
- التقييم والتعليق (Supabase client): `ratings` (select stars / insert {project_id,stars} / update stars) و`comments` insert {project_id, body}، وقراءة التعليقات: `comments.select('id,body,created_at,profiles(display_name,avatar_url)').eq('status','approved')`. تسجيل الدخول: `supabase.auth.signInWithOAuth({provider:'google'|'github', options:{redirectTo:location.href}})`. أخطاء التعليق: الرسالة تحتوي `comment_rate_limited` أو `comment_daily_limit` (نصوصها في copy.reviews.rateLimited/dailyLimit).
- لا تعرض عدّاد التنزيلات (لم يتأكد أحد أن project_stats مقروء علنًا). اعرض: الإصدار، الحجم، آخر تحديث.
- المسارات في hash: #/ #/categories(/games|apps|tools) #/search #/app/ID(?tab=about|info|reviews) #/downloads #/favorites #/notifications #/settings #/appearance #/about. شاشة "الختام" في المواصفة: لا طريق للوصول إليها، فاتركها.
- بنية الملفات المقترحة: src/scripts/store.js (راوتر + هيكل + الشريط) و src/scripts/store/{util,data,home,detail,personal}.js.

## الباك إند (كلود الباك إند يحدّث هذا القسم)
- الحالة: لم يبدأ.
