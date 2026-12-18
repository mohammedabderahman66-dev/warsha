-- تصنيف التطبيق (ألعاب | تطبيقات | أدوات). كان التصنيف يُؤخذ من projects.json فقط.
-- القيمة الافتراضية tools تطابق التطبيقين الموجودين. القراءة والكتابة تتبعان سياسات projects الحالية.
alter table public.projects add column if not exists category text not null default 'tools';
alter table public.projects drop constraint if exists projects_category_check;
alter table public.projects add constraint projects_category_check check (category in ('games', 'apps', 'tools'));
